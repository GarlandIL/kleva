import { DEFAULT_ENGINE_CONFIG } from "./config.js";
import {
  createInitialSkillState,
  difficultyLevelToB,
  effectiveTheta,
  getMasteryBand,
  masteryPercent,
  predictCorrectProbability,
  sigmoid,
} from "./mastery.js";
import type {
  EngineConfig,
  ItemMeta,
  MasteryBand,
  SkillState,
  SubjectCode,
  SubtopicId,
  SubtopicMeta,
} from "./types.js";

export interface DiagnosticClusterState {
  id: string;
  subtopicIds: SubtopicId[];
  jambWeight: number;
  prereqClusterIds: string[];
  theta: number;
  n: number;
  variance: number;
}

export interface DiagnosticSession {
  subject: SubjectCode;
  maxItems: number;
  answeredItemIds: string[];
  clusters: DiagnosticClusterState[];
  queuedClusterIds: string[];
  finished: boolean;
}

export interface WeaknessInsight {
  subtopic_id: SubtopicId;
  subject: SubjectCode;
  name: string;
  mastery: number;
  band: MasteryBand;
  jamb_weight: number;
  impact_score: number;
  needs_check: boolean;
}

export function deriveTopicClusterId(subtopic: SubtopicMeta): string {
  if (subtopic.topic_id) return subtopic.topic_id;
  const parts = subtopic.id.split(".");
  return parts.length >= 2 ? `${parts[0]}.${parts[1]}` : subtopic.id;
}

export function createDiagnosticSession(
  subject: SubjectCode,
  subtopics: readonly SubtopicMeta[],
  maxItems: number = 30,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): DiagnosticSession {
  const subjectSubtopics = subtopics.filter((s) => s.subject === subject);
  const clusterBySubtopic = new Map<SubtopicId, string>();
  const clusterMap = new Map<string, DiagnosticClusterState>();

  for (const sub of subjectSubtopics) {
    const cid = deriveTopicClusterId(sub);
    clusterBySubtopic.set(sub.id, cid);
    const existing = clusterMap.get(cid);
    if (existing) {
      existing.subtopicIds.push(sub.id);
      existing.jambWeight += sub.jamb_weight;
    } else {
      clusterMap.set(cid, {
        id: cid,
        subtopicIds: [sub.id],
        jambWeight: sub.jamb_weight,
        prereqClusterIds: [],
        theta: config.priorTheta,
        n: 0,
        variance: 1.0,
      });
    }
  }

  for (const sub of subjectSubtopics) {
    const cid = clusterBySubtopic.get(sub.id);
    if (!cid) continue;
    const cluster = clusterMap.get(cid);
    if (!cluster) continue;
    for (const prereqId of sub.prereqs) {
      const prereqCid = clusterBySubtopic.get(prereqId);
      if (
        prereqCid &&
        prereqCid !== cid &&
        !cluster.prereqClusterIds.includes(prereqCid)
      ) {
        cluster.prereqClusterIds.push(prereqCid);
      }
    }
  }

  const clusters = Array.from(clusterMap.values()).sort(
    (a, b) => b.jambWeight - a.jambWeight,
  );

  return {
    subject,
    maxItems,
    answeredItemIds: [],
    clusters,
    queuedClusterIds: [],
    finished: clusters.length === 0,
  };
}

function isDiagnosticStopReached(
  session: DiagnosticSession,
  answeredCount: number,
): boolean {
  if (answeredCount >= session.maxItems) return true;
  if (session.clusters.length === 0) return true;
  return session.clusters.every((c) => c.n >= 2 && c.variance <= 0.35);
}

export function selectNextDiagnosticItem(
  session: DiagnosticSession,
  allItems: readonly ItemMeta[],
  _config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): ItemMeta | null {
  if (session.finished) return null;
  if (isDiagnosticStopReached(session, session.answeredItemIds.length)) {
    return null;
  }

  const answeredSet = new Set(session.answeredItemIds);
  const subtopicToCluster = new Map<SubtopicId, DiagnosticClusterState>();
  for (const c of session.clusters) {
    for (const sid of c.subtopicIds) {
      subtopicToCluster.set(sid, c);
    }
  }

  const eligibleByCluster = new Map<string, ItemMeta[]>();
  for (const item of allItems) {
    if (item.pool === "mock") continue;
    if (answeredSet.has(item.id)) continue;
    const cluster = subtopicToCluster.get(item.subtopic_id);
    if (!cluster) continue;
    const list = eligibleByCluster.get(cluster.id) ?? [];
    list.push(item);
    eligibleByCluster.set(cluster.id, list);
  }

  let chosenCluster: DiagnosticClusterState | null = null;

  for (const queuedId of session.queuedClusterIds) {
    const items = eligibleByCluster.get(queuedId);
    const cluster = session.clusters.find((c) => c.id === queuedId);
    if (cluster && items && items.length > 0) {
      chosenCluster = cluster;
      break;
    }
  }

  if (!chosenCluster) {
    let bestScore = -1;
    for (const cluster of session.clusters) {
      const items = eligibleByCluster.get(cluster.id);
      if (!items || items.length === 0) continue;
      // Cover every cluster with at least 1 item early before refining
      const uncoveredBonus = cluster.n === 0 ? 10 : 1;
      const score = uncoveredBonus * cluster.variance * cluster.jambWeight;
      if (score > bestScore) {
        bestScore = score;
        chosenCluster = cluster;
      }
    }
  }

  if (!chosenCluster) return null;
  const poolItems = eligibleByCluster.get(chosenCluster.id) ?? [];
  if (poolItems.length === 0) return null;

  // Prefer diagnostic pool items when available, else practice items
  const diagnosticOnly = poolItems.filter((i) => i.pool === "diagnostic");
  const candidates = diagnosticOnly.length > 0 ? diagnosticOnly : poolItems;

  let bestItem = candidates[0]!;
  let smallestGap = Infinity;
  for (const candidate of candidates) {
    const b = candidate.b ?? difficultyLevelToB(candidate.difficulty);
    const gap = Math.abs(b - chosenCluster.theta);
    if (gap < smallestGap) {
      smallestGap = gap;
      bestItem = candidate;
    }
  }

  return bestItem;
}

export function recordDiagnosticAnswer(
  session: DiagnosticSession,
  item: ItemMeta,
  correct: boolean,
  _idk: boolean,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): DiagnosticSession {
  const b = item.b ?? difficultyLevelToB(item.difficulty);
  let targetClusterId: string | null = null;

  const updatedClusters = session.clusters.map((cluster) => {
    if (!cluster.subtopicIds.includes(item.subtopic_id)) {
      return cluster;
    }
    targetClusterId = cluster.id;
    const p = predictCorrectProbability(
      cluster.theta,
      b,
      config.guessingFloorC,
    );
    const pNoGuess = sigmoid(cluster.theta - b);
    const k = config.diagnosticK / (1 + 0.15 * cluster.n);
    const y = correct ? 1 : 0;
    const nextTheta = cluster.theta + k * (y - p);
    const infoGain = Math.max(0.1, 1.4 * pNoGuess * (1 - pNoGuess));
    const nextVariance = 1 / (1 / Math.max(0.05, cluster.variance) + infoGain);

    return {
      ...cluster,
      theta: nextTheta,
      n: cluster.n + 1,
      variance: nextVariance,
    };
  });

  const nextQueue = session.queuedClusterIds.filter(
    (id) => id !== targetClusterId,
  );

  if (!correct && targetClusterId) {
    const cluster = updatedClusters.find((c) => c.id === targetClusterId);
    if (cluster) {
      for (const prereqCid of cluster.prereqClusterIds) {
        const prereq = updatedClusters.find((c) => c.id === prereqCid);
        if (prereq && prereq.n < 2 && !nextQueue.includes(prereqCid)) {
          nextQueue.push(prereqCid);
        }
      }
    }
  }

  const nextAnswered = [...session.answeredItemIds, item.id];
  const nextSession: DiagnosticSession = {
    ...session,
    answeredItemIds: nextAnswered,
    clusters: updatedClusters,
    queuedClusterIds: nextQueue,
    finished: false,
  };

  return {
    ...nextSession,
    finished: isDiagnosticStopReached(nextSession, nextAnswered.length),
  };
}

export function finalizeDiagnosticSkillStates(
  session: DiagnosticSession,
  currentStates: ReadonlyMap<SubtopicId, SkillState>,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): Map<SubtopicId, SkillState> {
  const nextStates = new Map<SubtopicId, SkillState>(currentStates);

  for (const cluster of session.clusters) {
    for (const subtopicId of cluster.subtopicIds) {
      const existing = nextStates.get(subtopicId);
      if (existing && existing.n > 0) {
        continue;
      }
      const base = createInitialSkillState(subtopicId, config);
      nextStates.set(subtopicId, {
        ...base,
        theta: cluster.theta,
        n: 0,
        last_seen_ms: nowMs,
        stability_days: config.initialStabilityDays,
        inferred: true,
        needs_check: cluster.theta < -0.4,
      });
    }
  }

  return nextStates;
}

export function getWeaknessReport(
  subtopics: readonly SubtopicMeta[],
  states: ReadonlyMap<SubtopicId, SkillState>,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): WeaknessInsight[] {
  return subtopics
    .map((sub) => {
      const state =
        states.get(sub.id) ?? createInitialSkillState(sub.id, config);
      const thetaEff = effectiveTheta(state, nowMs, config);
      const mastery = masteryPercent(thetaEff, config.bRef);
      const band = getMasteryBand(state, nowMs, config);
      const impact = sub.jamb_weight * (1 - mastery / 100);

      return {
        subtopic_id: sub.id,
        subject: sub.subject,
        name: sub.name ?? sub.id,
        mastery: Math.round(mastery),
        band,
        jamb_weight: sub.jamb_weight,
        impact_score: Math.round(impact * 1000) / 1000,
        needs_check: state.needs_check,
      };
    })
    .sort((a, b) => b.impact_score - a.impact_score);
}
