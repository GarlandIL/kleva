import { z } from "zod";

export const EngineConfigSchema = z.object({
  guessingFloorC: z.number().min(0).max(0.5).default(0.2),
  k0: z.number().positive().default(0.8),
  alpha: z.number().nonnegative().default(0.15),
  diagnosticK: z.number().positive().default(1.2),
  mockKMultiplier: z.number().positive().max(1).default(0.5),
  priorTheta: z.number().default(0),
  bRef: z.number().default(0),
  initialStabilityDays: z.number().positive().default(2),
  stabilityGrowth: z.number().gt(1).default(2.2),
  stabilityDecay: z.number().gt(0).lt(1).default(0.5),
  maxStabilityDays: z.number().positive().default(120),
  reviewThresholdR: z.number().gt(0).lt(1).default(0.85),
  targetPracticeP: z.number().gt(0.25).lt(0.95).default(0.7),
  masteryGateM: z.number().min(0).max(100).default(70),
  masteryGateN: z.number().int().positive().default(6),
  masteredM: z.number().min(0).max(100).default(80),
  masteredS: z.number().positive().default(14),
  recencyExclusionDays: z.number().int().nonnegative().default(14),
  prereqPropagationFactor: z.number().min(0).max(1).default(0.3),
});
export type EngineConfig = z.infer<typeof EngineConfigSchema>;
