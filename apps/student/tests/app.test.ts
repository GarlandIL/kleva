import { describe, expect, it } from "vitest";
import { ALL_SUBJECT_CODES, ContentPackSchema } from "@kleva/content-schema";
import { predictUtmeScore, type SubjectCode, type SubtopicMeta } from "@kleva/engine";
import { IBASS_COURSES, PACKS_BY_SUBJECT } from "../src/data/catalog.js";

describe("student catalog, all 25 packs & engine integration", () => {
  it("loads and validates packs for all 25 official JAMB UTME subjects", () => {
    for (const code of ALL_SUBJECT_CODES) {
      const pack = PACKS_BY_SUBJECT[code];
      const parsed = ContentPackSchema.safeParse(pack);
      expect(parsed.success, `${code}: ${parsed.success ? "" : parsed.error.message}`).toBe(true);
      expect(pack.items.length).toBeGreaterThanOrEqual(2);
    }
    expect(PACKS_BY_SUBJECT.ENG.items.length).toBeGreaterThanOrEqual(40);
    expect(PACKS_BY_SUBJECT.MTH.items.length).toBeGreaterThanOrEqual(40);
  });

  it("loads IBASS course combinations", () => {
    expect(IBASS_COURSES.length).toBeGreaterThanOrEqual(15);
    expect(IBASS_COURSES.some((c) => c.id === "MBBS")).toBe(true);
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
