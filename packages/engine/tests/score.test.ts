import { describe, expect, it } from "vitest";
import {
  predictUtmeScore,
  type MockScoreSnapshot,
  type SkillState,
  type SubjectCode,
  type SubtopicMeta,
} from "../src/index.js";

const subjects: SubjectCode[] = ["ENG", "MTH", "BIO", "CHM"];

const subtopicsBySubject = new Map<SubjectCode, SubtopicMeta[]>([
  [
    "ENG",
    [{ id: "ENG.LEX.SYNONYMS", subject: "ENG", jamb_weight: 1, prereqs: [] }],
  ],
  [
    "MTH",
    [{ id: "MTH.ALG.LINEAR", subject: "MTH", jamb_weight: 1, prereqs: [] }],
  ],
  [
    "BIO",
    [{ id: "BIO.CELL.STRUCTURE", subject: "BIO", jamb_weight: 1, prereqs: [] }],
  ],
  [
    "CHM",
    [{ id: "CHM.ATOM.BONDING", subject: "CHM", jamb_weight: 1, prereqs: [] }],
  ],
]);

describe("score prediction", () => {
  it("predicts ~240 total for default prior theta = 0 (60% per subject with guessing)", () => {
    const now = Date.parse("2026-12-28T12:00:00.000Z");
    const pred = predictUtmeScore(
      subjects,
      subtopicsBySubject,
      new Map(),
      [],
      260,
      now,
    );

    expect(pred.total_mid).toBe(240);
    expect(pred.margin).toBe(25);
    expect(pred.total_low).toBe(215);
    expect(pred.total_high).toBe(265);
    expect(pred.status).toBe("behind");
  });

  it("blends recent mocks and narrows prediction margin as evidence grows", () => {
    const now = Date.parse("2026-12-28T12:00:00.000Z");
    const states = new Map<string, SkillState>([
      [
        "ENG.LEX.SYNONYMS",
        {
          subtopic_id: "ENG.LEX.SYNONYMS",
          theta: 1.5,
          n: 120,
          last_seen_ms: now,
          stability_days: 14,
          inferred: false,
          needs_check: false,
        },
      ],
      [
        "MTH.ALG.LINEAR",
        {
          subtopic_id: "MTH.ALG.LINEAR",
          theta: 1.5,
          n: 120,
          last_seen_ms: now,
          stability_days: 14,
          inferred: false,
          needs_check: false,
        },
      ],
    ]);

    const mocks: MockScoreSnapshot[] = [
      {
        submitted_at: "2026-12-20T12:00:00.000Z",
        total_score: 300,
        subject_scores: { ENG: 75, MTH: 75, BIO: 75, CHM: 75 },
      },
      {
        submitted_at: "2026-12-27T12:00:00.000Z",
        total_score: 320,
        subject_scores: { ENG: 80, MTH: 80, BIO: 80, CHM: 80 },
      },
    ];

    const pred = predictUtmeScore(
      subjects,
      subtopicsBySubject,
      states,
      mocks,
      270,
      now,
    );

    expect(pred.margin).toBe(10); // narrowed to minimum
    expect(pred.total_low).toBeGreaterThanOrEqual(270);
    expect(pred.status).toBe("on_track");
  });
});
