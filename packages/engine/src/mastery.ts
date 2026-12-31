import { DEFAULT_ENGINE_CONFIG } from "./config.js";
import type {
  BehaviorFlags,
  EngineConfig,
  EngineResponse,
  ItemMeta,
  MasteryBand,
  ResponseUpdateResult,
  SkillState,
  SubtopicId,
  SubtopicMeta,
} from "./types.js";

const MS_PER_DAY = 86_400_000;

const DIFFICULTY_B_MAP: Record<1 | 2 | 3 | 4 | 5, number> = {
  1: -1.5,
  2: -0.75,
  3: 0,
  4: 0.75,
  5: 1.5,
};

export function sigmoid(x: number): number {
  if (x >= 0) {
    const z = Math.exp(-x);
    return 1 / (1 + z);
  }
  const z = Math.exp(x);
  return z / (1 + z);
}

export function difficultyLevelToB(level: 1 | 2 | 3 | 4 | 5): number {
  return DIFFICULTY_B_MAP[level];
}

export function predictCorrectProbability(
  theta: number,
  b: number,
  guessingFloorC: number = DEFAULT_ENGINE_CONFIG.guessingFloorC,
): number {
  return guessingFloorC + (1 - guessingFloorC) * sigmoid(theta - b);
}

export function retention(deltaDays: number, stabilityDays: number): number {
  if (deltaDays <= 0) return 1;
  return Math.exp(-deltaDays / Math.max(0.01, stabilityDays));
}

export function createInitialSkillState(
  subtopicId: SubtopicId,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): SkillState {
  return {
    subtopic_id: subtopicId,
    theta: config.priorTheta,
    n: 0,
    last_seen_ms: null,
    stability_days: config.initialStabilityDays,
    inferred: false,
    needs_check: false,
  };
}

export function effectiveTheta(
  state: SkillState,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): number {
  if (state.last_seen_ms === null || state.theta <= config.priorTheta) {
    return state.theta;
  }
  const deltaDays = Math.max(0, (nowMs - state.last_seen_ms) / MS_PER_DAY);
  const r = retention(deltaDays, state.stability_days);
  return config.priorTheta + (state.theta - config.priorTheta) * r;
}

export function masteryPercent(
  thetaEff: number,
  bRef: number = DEFAULT_ENGINE_CONFIG.bRef,
): number {
  return sigmoid(thetaEff - bRef) * 100;
}

export function getMasteryBand(
  state: SkillState,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): MasteryBand {
  if (state.n === 0 && !state.inferred) {
    return "not_started";
  }
  const thetaEff = effectiveTheta(state, nowMs, config);
  const m = masteryPercent(thetaEff, config.bRef);

  if (m >= config.masteredM && state.stability_days >= config.masteredS) {
    return "mastered";
  }
  if (m >= 60) {
    return "strong";
  }
  if (m >= 40) {
    return "developing";
  }
  return "weak";
}

export function applyResponse(
  currentStates: ReadonlyMap<SubtopicId, SkillState>,
  response: EngineResponse,
  item: ItemMeta,
  subtopicMap: ReadonlyMap<SubtopicId, SubtopicMeta>,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): ResponseUpdateResult {
  const nextStates = new Map<SubtopicId, SkillState>(currentStates);
  const responseMs = Date.parse(response.created_at);

  const prev =
    nextStates.get(response.subtopic_id) ??
    createInitialSkillState(response.subtopic_id, config);

  const thetaEff = effectiveTheta(prev, responseMs, config);
  const b = item.b ?? difficultyLevelToB(item.difficulty);
  const p = predictCorrectProbability(thetaEff, b, config.guessingFloorC);

  let k =
    response.context === "diagnostic"
      ? config.diagnosticK
      : config.k0 / (1 + config.alpha * prev.n);

  if (response.context === "mock") {
    k *= config.mockKMultiplier;
  }

  const luckyGuess =
    response.correct &&
    response.time_ms < 0.25 * item.avg_time_s * 1000 &&
    p < 0.5;
  const bandBefore = getMasteryBand(prev, responseMs, config);
  const carelessSlip =
    !response.correct && !response.idk && bandBefore === "mastered";

  const flags: BehaviorFlags = { luckyGuess, carelessSlip };

  if (luckyGuess || carelessSlip) {
    k *= 0.5;
  }

  const y = response.correct ? 1 : 0;
  const deltaTheta = k * (y - p);
  const newTheta = thetaEff + deltaTheta;

  let newStability = prev.stability_days;
  if (prev.last_seen_ms === null) {
    newStability = config.initialStabilityDays;
  } else {
    const deltaDays = (responseMs - prev.last_seen_ms) / MS_PER_DAY;
    if (response.correct) {
      if (deltaDays >= 1) {
        newStability = Math.min(
          config.maxStabilityDays,
          prev.stability_days * config.stabilityGrowth,
        );
      }
    } else {
      newStability = Math.max(1, prev.stability_days * config.stabilityDecay);
    }
  }

  nextStates.set(response.subtopic_id, {
    subtopic_id: response.subtopic_id,
    theta: newTheta,
    n: prev.n + 1,
    last_seen_ms: responseMs,
    stability_days: newStability,
    inferred: false,
    needs_check: false,
  });

  // Prerequisite propagation
  const subtopicMeta = subtopicMap.get(response.subtopic_id);
  if (subtopicMeta) {
    for (const prereqId of subtopicMeta.prereqs) {
      const prereqPrev =
        nextStates.get(prereqId) ?? createInitialSkillState(prereqId, config);

      if (response.correct && deltaTheta > 0) {
        const prereqEff = effectiveTheta(prereqPrev, responseMs, config);
        nextStates.set(prereqId, {
          ...prereqPrev,
          theta: prereqEff + config.prereqPropagationFactor * deltaTheta,
          last_seen_ms: prereqPrev.last_seen_ms ?? responseMs,
          inferred: prereqPrev.n === 0 ? true : prereqPrev.inferred,
        });
      } else if (!response.correct) {
        const prereqBand = getMasteryBand(prereqPrev, responseMs, config);
        if (prereqBand === "not_started" || prereqBand === "weak") {
          nextStates.set(prereqId, {
            ...prereqPrev,
            needs_check: true,
          });
        }
      }
    }
  }

  return {
    states: nextStates,
    flags,
    probabilityBefore: p,
    deltaTheta,
  };
}

export function replayEvents(
  events: readonly EngineResponse[],
  itemMap: ReadonlyMap<string, ItemMeta>,
  subtopicMap: ReadonlyMap<SubtopicId, SubtopicMeta>,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): Map<SubtopicId, SkillState> {
  const seenIds = new Set<string>();
  const uniqueOrdered: EngineResponse[] = [];

  for (const ev of events) {
    if (!seenIds.has(ev.id)) {
      seenIds.add(ev.id);
      uniqueOrdered.push(ev);
    }
  }

  uniqueOrdered.sort((a, b) => {
    const dt = Date.parse(a.created_at) - Date.parse(b.created_at);
    return dt !== 0 ? dt : a.id.localeCompare(b.id);
  });

  let states = new Map<SubtopicId, SkillState>();
  for (const ev of uniqueOrdered) {
    const item = itemMap.get(ev.item_id);
    if (!item) continue;
    const res = applyResponse(states, ev, item, subtopicMap, config);
    states = res.states;
  }

  return states;
}
