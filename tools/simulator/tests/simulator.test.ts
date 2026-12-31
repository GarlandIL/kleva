import { describe, expect, it } from "vitest";
import { runSimulation } from "../src/simulate.js";

describe("synthetic student simulator", () => {
  it(
    "recovers true ability with correlation >= 0.80 within 30 items and beats random practice on weak topics",
    () => {
      const summary = runSimulation(1000);
      expect(summary.meanDiagnosticItems).toBeLessThanOrEqual(30);
      expect(summary.overallCorrelation).toBeGreaterThanOrEqual(0.8);
      expect(summary.adaptiveWeakGain).toBeGreaterThan(summary.randomWeakGain);
    },
    20_000,
  );
});
