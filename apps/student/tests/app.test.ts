import { describe, expect, it } from "vitest";
import { ContentPackSchema } from "@kleva/content-schema";
import { predictUtmeScore, type SubjectCode, type SubtopicMeta } from "@kleva/engine";
import { STARTER_PACKS } from "../src/data/starterPacks.js";

describe("student starter packs & engine integration", () => {
  it("validates every starter pack against ContentPackSchema", () => {
    for (const [subject, pack] of Object.entries(STARTER_PACKS)) {
      const parsed = ContentPackSchema.safeParse(pack);
      expect(parsed.success, `${subject}: ${parsed.success ? "" : parsed.error.message}`).toBe(true);
      expect(pack.items.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("computes baseline prediction for 4 subjects", () => {
    const subjects: SubjectCode[] = ["ENG", "MTH", "CHM", "PHY"];
    const map = new Map<SubjectCode, SubtopicMeta[]>(
      subjects.map((s) => [
        s,
        [{ id: `${s}.BASE.CORE`, subject: s, jamb_weight: 1, prereqs: [] }],
      ]),
    );
    const pred = predictUtmeScore(subjects, map, new Map(), [], 260, Date.now());
    expect(pred.subjects).toHaveLength(4);
    expect(pred.total_mid).toBe(240);
  });
});
