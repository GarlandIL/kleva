import type { EngineConfig } from "@kleva/content-schema";

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  guessingFloorC: 0.2,
  k0: 0.8,
  alpha: 0.15,
  diagnosticK: 1.2,
  mockKMultiplier: 0.5,
  priorTheta: 0,
  bRef: 0,
  initialStabilityDays: 2,
  stabilityGrowth: 2.2,
  stabilityDecay: 0.5,
  maxStabilityDays: 120,
  reviewThresholdR: 0.85,
  targetPracticeP: 0.7,
  masteryGateM: 70,
  masteryGateN: 6,
  masteredM: 80,
  masteredS: 14,
  recencyExclusionDays: 14,
  prereqPropagationFactor: 0.3,
};
