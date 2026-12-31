import { describe, expect, it } from "vitest";
import {
  generateDailyMission,
  type ItemMeta,
  type SkillState,
  type SubtopicMeta,
} from "../src/index.js";

const now = Date.parse("2026-12-31T12:00:00.000Z");
const examDateMs = Date.parse("2027-04-20T08:00:00.000Z");

const subtopics: SubtopicMeta[] = [
  { id: "ENG.LEX.SYNONYMS", subject: "ENG", name: "Synonyms", jamb_weight: 0.5, prereqs: [] },
  { id: "ENG.STRUCT.CONCORD", subject: "ENG", name: "Concord", jamb_weight: 0.5, prereqs: [] },
  { id: "MTH.NUM.INDICES", subject: "MTH", name: "Indices", jamb_weight: 0.5, prereqs: [] },
  { id: "MTH.NUM.LOGS", subject: "MTH", name: "Logarithms", jamb_weight: 0.5, prereqs: ["MTH.NUM.INDICES"] },
];

function makeItems(): ItemMeta[] {
  const result: ItemMeta[] = [];
  for (const sub of subtopics) {
    for (let i = 1; i <= 10; i++) {
      result.push({
        id: `${sub.id}-${i}`,
        subtopic_id: sub.id,
        difficulty: ((i % 5) + 1) as 1 | 2 | 3 | 4 | 5,
        avg_time_s: 60,
        pool: i === 10 ? "mock" : "practice",
      });
    }
  }
  return result;
}

describe("daily mission generator", () => {
  it("excludes mock items, fits time budget, and mixes subjects", () => {
    const states = new Map<string, SkillState>([
      [
        "ENG.LEX.SYNONYMS",
        {
          subtopic_id: "ENG.LEX.SYNONYMS",
          theta: 1.2,
          n: 5,
          last_seen_ms: now - 1 * 86_400_000,
          stability_days: 6,
          inferred: false,
          needs_check: false,
        },
      ],
      [
        "MTH.NUM.INDICES",
        {
          subtopic_id: "MTH.NUM.INDICES",
          theta: -1.1,
          n: 2,
          last_seen_ms: now - 2 * 86_400_000,
          stability_days: 2,
          inferred: false,
          needs_check: false,
        },
      ],
      [
        "ENG.STRUCT.CONCORD",
        {
          subtopic_id: "ENG.STRUCT.CONCORD",
          theta: -0.9,
          n: 2,
          last_seen_ms: now - 5 * 86_400_000,
          stability_days: 2,
          inferred: false,
          needs_check: false,
        },
      ],
    ]);

    const mission = generateDailyMission({
      selectedSubjects: ["ENG", "MTH"],
      subtopics,
      items: makeItems(),
      states,
      recentExposures: [],
      dailyMinutes: 30,
      examDateMs,
      lastActiveMs: now - 86_400_000,
      lastMockMs: now - 10 * 86_400_000,
      nowMs: now,
    });

    expect(mission.isWelcomeBack).toBe(false);
    expect(mission.suggestMock).toBe(true);
    expect(mission.allItems.length).toBeGreaterThan(0);
    expect(mission.allItems.every((m) => m.item.pool !== "mock")).toBe(true);
    expect(mission.estimatedMinutes).toBeLessThanOrEqual(36);

    const subjectsCovered = new Set(
      mission.allItems.map((m) => m.subtopic_id.split(".")[0]),
    );
    expect(subjectsCovered.size).toBeGreaterThanOrEqual(2);
  });

  it("generates a short welcome-back review mission after 3+ missed days", () => {
    const states = new Map<string, SkillState>([
      [
        "ENG.LEX.SYNONYMS",
        {
          subtopic_id: "ENG.LEX.SYNONYMS",
          theta: 0.4,
          n: 3,
          last_seen_ms: now - 5 * 86_400_000,
          stability_days: 2,
          inferred: false,
          needs_check: false,
        },
      ],
    ]);

    const mission = generateDailyMission({
      selectedSubjects: ["ENG", "MTH"],
      subtopics,
      items: makeItems(),
      states,
      recentExposures: [],
      dailyMinutes: 45,
      examDateMs,
      lastActiveMs: now - 4 * 86_400_000,
      lastMockMs: now - 2 * 86_400_000,
      nowMs: now,
    });

    expect(mission.isWelcomeBack).toBe(true);
    expect(mission.estimatedMinutes).toBeLessThanOrEqual(11);
    expect(mission.blocks.review.length).toBeGreaterThan(0);
  });
});
