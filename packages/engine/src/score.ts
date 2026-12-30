import { DEFAULT_ENGINE_CONFIG } from "./config.js";
import {
  createInitialSkillState,
  effectiveTheta,
  predictCorrectProbability,
} from "./mastery.js";
import type {
  EngineConfig,
  MockScoreSnapshot,
  OnTrackStatus,
  SkillState,
  SubjectCode,
  SubjectPrediction,
  SubtopicId,
  SubtopicMeta,
  UtmePrediction,
} from "./types.js";

export function predictSubjectScore(
  subtopics: readonly SubtopicMeta[],
  states: ReadonlyMap<SubtopicId, SkillState>,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): number {
  if (subtopics.length === 0) return 0;

  let weightedSum = 0;
  let totalWeight = 0;

  for (const sub of subtopics) {
    const state =
      states.get(sub.id) ?? createInitialSkillState(sub.id, config);
    const thetaEff = effectiveTheta(state, nowMs, config);
    const p = predictCorrectProbability(
      thetaEff,
      config.bRef,
      config.guessingFloorC,
    );
    weightedSum += sub.jamb_weight * p;
    totalWeight += sub.jamb_weight;
  }

  if (totalWeight <= 0) return 0;
  return 100 * (weightedSum / totalWeight);
}

export function predictUtmeScore(
  selectedSubjects: readonly SubjectCode[],
  subtopicsBySubject: ReadonlyMap<SubjectCode, readonly SubtopicMeta[]>,
  states: ReadonlyMap<SubtopicId, SkillState>,
  mocks: readonly MockScoreSnapshot[],
  targetScore: number,
  nowMs: number,
  config: EngineConfig = DEFAULT_ENGINE_CONFIG,
): UtmePrediction {
  const orderedMocks = [...mocks].sort(
    (a, b) => Date.parse(b.submitted_at) - Date.parse(a.submitted_at),
  );
  const recentTwo = orderedMocks.slice(0, 2);
  const m = orderedMocks.length;
  const lambda = 1 / (1 + 0.5 * m);

  const subjectPredictions: SubjectPrediction[] = selectedSubjects.map(
    (subject) => {
      const subtopics = subtopicsBySubject.get(subject) ?? [];
      const modelScore = predictSubjectScore(subtopics, states, nowMs, config);

      const mockScoresForSubject = recentTwo
        .map((mk) => mk.subject_scores[subject])
        .filter((s): s is number => typeof s === "number");

      const blendedScore =
        mockScoresForSubject.length > 0
          ? lambda * modelScore +
            (1 - lambda) *
              (mockScoresForSubject.reduce((a, b) => a + b, 0) /
                mockScoresForSubject.length)
          : modelScore;

      return {
        subject,
        model_score: Math.round(modelScore * 10) / 10,
        blended_score: Math.round(blendedScore * 10) / 10,
      };
    },
  );

  const totalRaw = subjectPredictions.reduce(
    (sum, s) => sum + s.blended_score,
    0,
  );
  const totalMid = Math.round(totalRaw);

  let totalAttempts = 0;
  for (const state of states.values()) {
    totalAttempts += state.n;
  }

  // Range narrows from ±25 down to ±10 as evidence (attempts + mocks) grows
  const marginReduction = Math.min(15, totalAttempts / 20 + m * 2.5);
  const margin = Math.round(Math.max(10, 25 - marginReduction));

  const totalLow = Math.max(0, totalMid - margin);
  const totalHigh = Math.min(400, totalMid + margin);

  let status: OnTrackStatus;
  if (totalLow >= targetScore) {
    status = "on_track";
  } else if (totalMid >= targetScore - 15) {
    status = "close";
  } else {
    status = "behind";
  }

  return {
    subjects: subjectPredictions,
    total_mid: totalMid,
    total_low: totalLow,
    total_high: totalHigh,
    margin,
    status,
  };
}
