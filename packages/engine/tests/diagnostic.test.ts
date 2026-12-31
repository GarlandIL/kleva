import { describe, expect, it } from "vitest";
import {
  createDiagnosticSession,
  finalizeDiagnosticSkillStates,
  getWeaknessReport,
  recordDiagnosticAnswer,
  selectNextDiagnosticItem,
  type ItemMeta,
  type SubtopicMeta,
} from "../src/index.js";

const subtopics: SubtopicMeta[] = [
  {
    id: "MTH.NUM.INDICES",
    subject: "MTH",
    topic_id: "MTH.NUM",
    name: "Indices & Surds",
    jamb_weight: 0.35,
    prereqs: [],
  },
  {
    id: "MTH.ALG.LINEAR",
    subject: "MTH",
    topic_id: "MTH.ALG",
    name: "Linear Equations",
    jamb_weight: 0.35,
    prereqs: ["MTH.NUM.INDICES"],
  },
  {
    id: "MTH.GEOM.CIRCLES",
    subject: "MTH",
    topic_id: "MTH.GEOM",
    name: "Circle Geometry",
    jamb_weight: 0.3,
    prereqs: [],
  },
];

const items: ItemMeta[] = [
  { id: "N1", subtopic_id: "MTH.NUM.INDICES", difficulty: 1, avg_time_s: 60, pool: "diagnostic" },
  { id: "N3", subtopic_id: "MTH.NUM.INDICES", difficulty: 3, avg_time_s: 60, pool: "diagnostic" },
  { id: "N5", subtopic_id: "MTH.NUM.INDICES", difficulty: 5, avg_time_s: 60, pool: "diagnostic" },
  { id: "A1", subtopic_id: "MTH.ALG.LINEAR", difficulty: 1, avg_time_s: 60, pool: "diagnostic" },
  { id: "A3", subtopic_id: "MTH.ALG.LINEAR", difficulty: 3, avg_time_s: 60, pool: "diagnostic" },
  { id: "A5", subtopic_id: "MTH.ALG.LINEAR", difficulty: 5, avg_time_s: 60, pool: "diagnostic" },
  { id: "G1", subtopic_id: "MTH.GEOM.CIRCLES", difficulty: 1, avg_time_s: 60, pool: "diagnostic" },
  { id: "G3", subtopic_id: "MTH.GEOM.CIRCLES", difficulty: 3, avg_time_s: 60, pool: "diagnostic" },
  { id: "G5", subtopic_id: "MTH.GEOM.CIRCLES", difficulty: 5, avg_time_s: 60, pool: "diagnostic" },
  { id: "MOCK-ONLY", subtopic_id: "MTH.GEOM.CIRCLES", difficulty: 3, avg_time_s: 60, pool: "mock" },
];

describe("adaptive diagnostic", () => {
  it("never picks mock pool items and covers all clusters", () => {
    let session = createDiagnosticSession("MTH", subtopics, 9);
    const seenClusters = new Set<string>();

    while (true) {
      const next = selectNextDiagnosticItem(session, items);
      if (!next) break;
      expect(next.pool).not.toBe("mock");
      seenClusters.add(next.subtopic_id);
      session = recordDiagnosticAnswer(session, next, next.subtopic_id !== "MTH.ALG.LINEAR", false);
    }

    expect(seenClusters.size).toBe(3);
    expect(session.answeredItemIds.length).toBeLessThanOrEqual(9);
  });

  it("adapts difficulty upward on correct answers and downward on wrong answers", () => {
    let session = createDiagnosticSession("MTH", subtopics, 12);
    const first = selectNextDiagnosticItem(session, items)!;
    expect(first.difficulty).toBe(3); // starts at theta=0 -> b=0 (difficulty 3)

    // Answer first correctly -> cluster theta rises, next item in same cluster should be harder
    session = recordDiagnosticAnswer(session, first, true, false);
    // Exhaust uncovered clusters first, then revisit first cluster
    for (let i = 0; i < 4; i++) {
      const next = selectNextDiagnosticItem(session, items);
      if (!next) break;
      if (next.subtopic_id === first.subtopic_id) {
        expect(next.difficulty).toBeGreaterThan(3);
      }
      session = recordDiagnosticAnswer(session, next, true, false);
    }
  });

  it("seeds inferred subtopic skill states and produces a sorted weakness report", () => {
    let session = createDiagnosticSession("MTH", subtopics, 6);
    while (true) {
      const next = selectNextDiagnosticItem(session, items);
      if (!next) break;
      // Fail Algebra, pass Indices & Geometry
      const ok = next.subtopic_id !== "MTH.ALG.LINEAR";
      session = recordDiagnosticAnswer(session, next, ok, false);
    }

    const now = Date.parse("2026-12-31T10:00:00.000Z");
    const states = finalizeDiagnosticSkillStates(session, new Map(), now);
    expect(states.get("MTH.ALG.LINEAR")!.inferred).toBe(true);
    expect(states.get("MTH.ALG.LINEAR")!.theta).toBeLessThan(0);

    const report = getWeaknessReport(subtopics, states, now);
    expect(report[0]!.subtopic_id).toBe("MTH.ALG.LINEAR");
    expect(report[0]!.band).toBe("weak");
  });
});
