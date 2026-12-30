import { describe, expect, it } from "vitest";
import { predictUtmeScore, type SubjectCode, type SubtopicMeta } from "@kleva/engine";

describe("student app engine integration", () => {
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
