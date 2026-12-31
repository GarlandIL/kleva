import { DEFAULT_ENGINE_CONFIG } from "./config.js";
import {
  createInitialSkillState,
  difficultyLevelToB,
  effectiveTheta,
  getMasteryBand,
  masteryPercent,
  predictCorrectProbability,
  retention,
} from "./mastery.js";
import { predictSubjectScore } from "./score.js";
import type {
  EngineConfig,
  ItemMeta,
  SkillState,
  SubjectCode,
  SubtopicId,
  SubtopicMeta,
} from "./types.js";

const MS_PER_DAY = 86_400_000;

export type MissionBlockType = "warmup" | "focus" | "review" | "stretch";

export interface RecentItemExposure {
  item_id: string;
  answered_at_ms: number;
}

export interface MissionGeneratorInput {
  selectedSubjects: readonly SubjectCode[];
  subtopics: readonly SubtopicMeta[];
  items: readonly ItemMeta[];
  states: ReadonlyMap<SubtopicId, SkillState>;
  recentExposures: readonly RecentItemExposure[];
  dailyMinutes: number;
  examDateMs: number;
  lastActiveMs: number | null;
  lastMockMs: number | null;
  nowMs: number;
  config?: EngineConfig;
}

export interface MissionItem {
  item: ItemMeta;
  block: MissionBlockType;
  subtopic_id: SubtopicId;
  reason: string;
}

export interface DailyMission {
  id: string;
  date: string;
  estimatedMinutes: number;
  isWelcomeBack: boolean;
  blocks: {
    warmup: MissionItem[];
    focus: MissionItem[];
    review: MissionItem[];
    stretch: MissionItem[];
  };
  allItems: MissionItem[];
  focusSubtopics: SubtopicId[];
  suggestMock: boolean;
}

interface ScoredSubtopic {
  subtopic: SubtopicMeta;
  mastery: number;
  retention: number;
  priority: number;
  ready: boolean;
  daysSinceSeen: number;
}

function selectPracticeItemForSubtopic(
  subtopicId: SubtopicId,
  thetaEff: number,
  targetP: number,
  items: readonly ItemMeta[],
  usedItemIds: Set<string>,
  recentCutoffMs: number,
  recentMap: Map<string, number>,
  config: EngineConfig,
): ItemMeta | null {
  const pool = items.filter(
    (item) =>
      item.subtopic_id === subtopicId &&
      item.pool !== "mock" &&
      !usedItemIds.has(item.id),
  );
  if (pool.length === 0) return null;

  const nonRecent = pool.filter((item) => {
    const seenAt = recentMap.get(item.id);
    return seenAt === undefined || seenAt < recentCutoffMs;
  });
  const candidates = nonRecent.length > 0 ? nonRecent : pool;

  let best = candidates[0]!;
  let bestScore = Infinity;

  for (const candidate of candidates) {
    const b = candidate.b ?? difficultyLevelToB(candidate.difficulty);
    const p = predictCorrectProbability(thetaEff, b, config.guessingFloorC);
    const pGap = Math.abs(p - targetP);
    const exposurePenalty = (candidate.total_responses ?? 0) * 0.0001;
    const score = pGap + exposurePenalty;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return best;
}

export function generateDailyMission(
  input: MissionGeneratorInput,
): DailyMission {
  const config = input.config ?? DEFAULT_ENGINE_CONFIG;
  const {
    selectedSubjects,
    subtopics,
    items,
    states,
    recentExposures,
    dailyMinutes,
    examDateMs,
    lastActiveMs,
    lastMockMs,
    nowMs,
  } = input;

  const dateStr = new Date(nowMs).toISOString().slice(0, 10);
  const recentMap = new Map<string, number>();
  for (const exp of recentExposures) {
    const prev = recentMap.get(exp.item_id);
    if (prev === undefined || exp.answered_at_ms > prev) {
      recentMap.set(exp.item_id, exp.answered_at_ms);
    }
  }
  const recentCutoffMs = nowMs - config.recencyExclusionDays * MS_PER_DAY;

  const activeSubtopics = subtopics.filter((s) =>
    selectedSubjects.includes(s.subject),
  );
  const subtopicById = new Map<SubtopicId, SubtopicMeta>();
  for (const sub of activeSubtopics) {
    subtopicById.set(sub.id, sub);
  }

  const subjectScores = new Map<SubjectCode, number>();
  for (const subj of selectedSubjects) {
    const subs = activeSubtopics.filter((s) => s.subject === subj);
    subjectScores.set(subj, predictSubjectScore(subs, states, nowMs, config));
  }

  const daysToExam = Math.max(0, (examDateMs - nowMs) / MS_PER_DAY);
  const missedDays =
    lastActiveMs === null ? 0 : Math.max(0, (nowMs - lastActiveMs) / MS_PER_DAY);
  const isWelcomeBack = missedDays >= 3;

  const scoredMap = new Map<SubtopicId, ScoredSubtopic>();
  for (const sub of activeSubtopics) {
    const state = states.get(sub.id) ?? createInitialSkillState(sub.id, config);
    const thetaEff = effectiveTheta(state, nowMs, config);
    const m = masteryPercent(thetaEff, config.bRef);
    const daysSinceSeen =
      state.last_seen_ms === null
        ? 999
        : Math.max(0, (nowMs - state.last_seen_ms) / MS_PER_DAY);
    const r =
      state.last_seen_ms === null
        ? 1
        : retention(daysSinceSeen, state.stability_days);

    const prereqsMet = sub.prereqs.every((pid) => {
      const pState = states.get(pid) ?? createInitialSkillState(pid, config);
      const pTheta = effectiveTheta(pState, nowMs, config);
      return masteryPercent(pTheta, config.bRef) >= 50;
    });

    const subjScore = subjectScores.get(sub.subject) ?? 50;
    const distanceFactor = 1 + Math.max(0, (70 - subjScore) / 100);
    const wK = sub.jamb_weight * distanceFactor;
    const readyK = prereqsMet ? 1.0 : 0.2;
    const urgency =
      daysToExam < 21 && sub.jamb_weight >= 0.06
        ? 1.5
        : daysToExam < 21 && sub.jamb_weight < 0.04 && state.n === 0
          ? 0.25
          : 1.0;

    const priority = wK * (1 - m / 100) * readyK * urgency;

    scoredMap.set(sub.id, {
      subtopic: sub,
      mastery: m,
      retention: r,
      priority,
      ready: prereqsMet,
      daysSinceSeen,
    });
  }

  // Propagate priority to weak prerequisites when an advanced subtopic is blocked
  for (const entry of scoredMap.values()) {
    if (!entry.ready) {
      for (const pid of entry.subtopic.prereqs) {
        const prereqEntry = scoredMap.get(pid);
        if (prereqEntry && prereqEntry.mastery < 50) {
          prereqEntry.priority += entry.priority * 1.5;
        }
      }
    }
  }

  const usedItemIds = new Set<string>();
  const warmup: MissionItem[] = [];
  const focus: MissionItem[] = [];
  const review: MissionItem[] = [];
  const stretch: MissionItem[] = [];
  const focusSubtopics: SubtopicId[] = [];

  const targetSeconds = (isWelcomeBack ? 10 : dailyMinutes) * 60;
  let accumulatedSeconds = 0;

  const pushItem = (
    bucket: MissionItem[],
    block: MissionBlockType,
    subtopicId: SubtopicId,
    targetP: number,
    reason: string,
  ): boolean => {
    const state =
      states.get(subtopicId) ?? createInitialSkillState(subtopicId, config);
    const thetaEff = effectiveTheta(state, nowMs, config);
    const item = selectPracticeItemForSubtopic(
      subtopicId,
      thetaEff,
      targetP,
      items,
      usedItemIds,
      recentCutoffMs,
      recentMap,
      config,
    );
    if (!item) return false;
    usedItemIds.add(item.id);
    accumulatedSeconds += item.avg_time_s;
    bucket.push({ item, block, subtopic_id: subtopicId, reason });
    return true;
  };

  if (isWelcomeBack) {
    const reviewCandidates = Array.from(scoredMap.values()).sort(
      (a, b) => a.retention - b.retention || b.priority - a.priority,
    );
    for (const candidate of reviewCandidates) {
      if (accumulatedSeconds >= targetSeconds * 0.95) break;
      pushItem(
        review,
        "review",
        candidate.subtopic.id,
        0.75,
        "Quick refresher after a short break",
      );
    }
  } else {
    // 1. Warm-up (~10%): Strong or Mastered topics for momentum
    const warmupBudget = targetSeconds * 0.12;
    const strongSubs = Array.from(scoredMap.values())
      .filter((s) => {
        const st =
          states.get(s.subtopic.id) ??
          createInitialSkillState(s.subtopic.id, config);
        const band = getMasteryBand(st, nowMs, config);
        return band === "strong" || band === "mastered";
      })
      .sort((a, b) => b.mastery - a.mastery);

    for (const s of strongSubs) {
      if (accumulatedSeconds >= warmupBudget || warmup.length >= 3) break;
      pushItem(
        warmup,
        "warmup",
        s.subtopic.id,
        0.82,
        "Confidence warm-up on a strong topic",
      );
    }

    // 2. Focus (~55%): top priority subtopics, keeping >= 2 subjects and catching neglected subjects
    const focusBudget = targetSeconds * 0.65;
    const priorityRanked = Array.from(scoredMap.values())
      .filter(
        (s) =>
          !(
            s.mastery >= config.masteryGateM &&
            (states.get(s.subtopic.id)?.n ?? 0) >= config.masteryGateN
          ),
      )
      .sort((a, b) => b.priority - a.priority);

    const neglectedSubject = selectedSubjects.find((subj) => {
      const subjSubs = activeSubtopics.filter((s) => s.subject === subj);
      const lastSeen = subjSubs.reduce((max, s) => {
        const ls = states.get(s.id)?.last_seen_ms ?? 0;
        return Math.max(max, ls);
      }, 0);
      return lastSeen > 0 && (nowMs - lastSeen) / MS_PER_DAY >= 3;
    });

    const chosenFocus: ScoredSubtopic[] = [];
    if (neglectedSubject) {
      const topNeglected = priorityRanked.find(
        (s) => s.subtopic.subject === neglectedSubject,
      );
      if (topNeglected) chosenFocus.push(topNeglected);
    }

    for (const candidate of priorityRanked) {
      if (chosenFocus.length >= 2) break;
      if (
        chosenFocus.some((c) => c.subtopic.id === candidate.subtopic.id)
      ) {
        continue;
      }
      if (
        chosenFocus.length === 1 &&
        chosenFocus[0]!.subtopic.subject === candidate.subtopic.subject
      ) {
        // Prefer picking a second subject for diversity if another high-priority subject exists
        const alt = priorityRanked.find(
          (c) => c.subtopic.subject !== chosenFocus[0]!.subtopic.subject,
        );
        if (alt) {
          chosenFocus.push(alt);
          continue;
        }
      }
      chosenFocus.push(candidate);
    }

    for (const target of chosenFocus) {
      focusSubtopics.push(target.subtopic.id);
      let addedForSub = 0;
      while (accumulatedSeconds < focusBudget && addedForSub < 8) {
        const added = pushItem(
          focus,
          "focus",
          target.subtopic.id,
          config.targetPracticeP,
          `High-yield focus: ${target.subtopic.name ?? target.subtopic.id}`,
        );
        if (!added) break;
        addedForSub += 1;
      }
    }

    // 3. Spaced-repetition Review (~25%)
    const reviewBudget = targetSeconds * 0.9;
    const dueForReview = Array.from(scoredMap.values())
      .filter(
        (s) =>
          s.retention < config.reviewThresholdR &&
          !focusSubtopics.includes(s.subtopic.id),
      )
      .sort((a, b) => a.retention - b.retention);

    for (const due of dueForReview) {
      if (accumulatedSeconds >= reviewBudget) break;
      let count = 0;
      while (accumulatedSeconds < reviewBudget && count < 3) {
        const added = pushItem(
          review,
          "review",
          due.subtopic.id,
          0.75,
          "Memory review before retention fades",
        );
        if (!added) break;
        count += 1;
      }
    }

    // 4. Stretch (~10%) or fill remaining budget
    const stretchCandidates = Array.from(scoredMap.values())
      .filter((s) => s.mastery >= 40)
      .sort((a, b) => b.subtopic.jamb_weight - a.subtopic.jamb_weight);

    for (const st of stretchCandidates) {
      if (accumulatedSeconds >= targetSeconds || stretch.length >= 3) break;
      pushItem(
        stretch,
        "stretch",
        st.subtopic.id,
        0.55,
        "Exam-level stretch question",
      );
    }
  }

  const allItems = [...warmup, ...focus, ...review, ...stretch];
  const estimatedMinutes = Math.max(
    1,
    Math.round(accumulatedSeconds / 60),
  );

  const mockIntervalDays = dailyMinutes < 30 ? 14 : 7;
  const suggestMock =
    lastMockMs === null ||
    (nowMs - lastMockMs) / MS_PER_DAY >= mockIntervalDays;

  return {
    id: `mission-${dateStr}`,
    date: dateStr,
    estimatedMinutes,
    isWelcomeBack,
    blocks: { warmup, focus, review, stretch },
    allItems,
    focusSubtopics,
    suggestMock,
  };
}
