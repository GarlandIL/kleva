import { describe, expect, it } from "vitest";
import {
  DEFAULT_ENGINE_CONFIG,
  applyResponse,
  createInitialSkillState,
  difficultyLevelToB,
  effectiveTheta,
  getMasteryBand,
  masteryPercent,
  predictCorrectProbability,
  replayEvents,
  retention,
  sigmoid,
  type EngineResponse,
  type ItemMeta,
  type SkillState,
  type SubtopicMeta,
} from "../src/index.js";

const SUB_INDICES = "MTH.NUM.INDICES" as const;
const SUB_LOGS = "MTH.NUM.LOGARITHMS" as const;

const subtopicMap = new Map<string, SubtopicMeta>([
  [
    SUB_INDICES,
    { id: SUB_INDICES, subject: "MTH", jamb_weight: 0.08, prereqs: [] },
  ],
  [
    SUB_LOGS,
    {
      id: SUB_LOGS,
      subject: "MTH",
      jamb_weight: 0.08,
      prereqs: [SUB_INDICES],
    },
  ],
]);

const itemEasy: ItemMeta = {
  id: "MTH-1",
  subtopic_id: SUB_LOGS,
  difficulty: 1,
  avg_time_s: 60,
};

const itemMed: ItemMeta = {
  id: "MTH-3",
  subtopic_id: SUB_LOGS,
  difficulty: 3,
  avg_time_s: 60,
};

const itemHard: ItemMeta = {
  id: "MTH-5",
  subtopic_id: SUB_LOGS,
  difficulty: 5,
  avg_time_s: 60,
};

describe("mastery model", () => {
  it("computes probability with guessing floor c = 0.2", () => {
    expect(sigmoid(0)).toBeCloseTo(0.5, 5);
    expect(difficultyLevelToB(3)).toBe(0);
    // At theta = b, P = 0.2 + 0.8 * 0.5 = 0.6
    expect(predictCorrectProbability(0, 0, 0.2)).toBeCloseTo(0.6, 5);
    // Very low theta still has guessing floor >= 0.2
    expect(predictCorrectProbability(-10, 0, 0.2)).toBeGreaterThanOrEqual(0.2);
    expect(predictCorrectProbability(-10, 0, 0.2)).toBeLessThan(0.21);
  });

  it("updates theta up on correct answer and down on wrong/idk", () => {
    const start = new Map<string, SkillState>();
    const ok = applyResponse(
      start,
      {
        id: "ev-1",
        item_id: itemMed.id,
        subtopic_id: SUB_LOGS,
        correct: true,
        idk: false,
        time_ms: 45_000,
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemMed,
      subtopicMap,
    );
    const s1 = ok.states.get(SUB_LOGS)!;
    expect(s1.theta).toBeGreaterThan(0);
    expect(s1.n).toBe(1);

    const idk = applyResponse(
      start,
      {
        id: "ev-2",
        item_id: itemMed.id,
        subtopic_id: SUB_LOGS,
        correct: false,
        idk: true,
        time_ms: 5_000,
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemMed,
      subtopicMap,
    );
    const s2 = idk.states.get(SUB_LOGS)!;
    expect(s2.theta).toBeLessThan(0);
    expect(s2.n).toBe(1);
  });

  it("applies forgetting curve and spaced-repetition stability growth", () => {
    const day0 = Date.parse("2026-12-01T10:00:00.000Z");
    const day10 = Date.parse("2026-12-11T10:00:00.000Z");

    const state: SkillState = {
      subtopic_id: SUB_LOGS,
      theta: 2.0,
      n: 4,
      last_seen_ms: day0,
      stability_days: 2,
      inferred: false,
      needs_check: false,
    };

    expect(retention(0, 2)).toBe(1);
    const r10 = retention(10, 2);
    expect(r10).toBeLessThan(0.02);
    const decayed = effectiveTheta(state, day10);
    expect(decayed).toBeLessThan(0.1);
    expect(masteryPercent(decayed)).toBeLessThan(55);

    // Forgetting never pulls a negative theta upward toward priorTheta
    const weakState: SkillState = {
      subtopic_id: SUB_LOGS,
      theta: -1.4,
      n: 2,
      last_seen_ms: day0,
      stability_days: 2,
      inferred: false,
      needs_check: false,
    };
    expect(effectiveTheta(weakState, day10)).toBe(-1.4);

    // A correct answer after >= 1 day multiplies stability by 2.2
    const res = applyResponse(
      new Map([[SUB_LOGS, state]]),
      {
        id: "ev-3",
        item_id: itemMed.id,
        subtopic_id: SUB_LOGS,
        correct: true,
        idk: false,
        time_ms: 40_000,
        context: "practice",
        created_at: "2026-12-03T10:00:00.000Z",
      },
      itemMed,
      subtopicMap,
    );
    expect(res.states.get(SUB_LOGS)!.stability_days).toBeCloseTo(4.4, 5);

    // A wrong answer halves stability (floored at 1)
    const wrongRes = applyResponse(
      new Map([[SUB_LOGS, { ...state, stability_days: 4 }]]),
      {
        id: "ev-4",
        item_id: itemMed.id,
        subtopic_id: SUB_LOGS,
        correct: false,
        idk: false,
        time_ms: 40_000,
        context: "practice",
        created_at: "2026-12-03T10:00:00.000Z",
      },
      itemMed,
      subtopicMap,
    );
    expect(wrongRes.states.get(SUB_LOGS)!.stability_days).toBe(2);
  });

  it("requires both high M and stability >= 14 days for mastered band", () => {
    const now = Date.parse("2026-12-28T10:00:00.000Z");
    expect(
      getMasteryBand(createInitialSkillState(SUB_LOGS), now),
    ).toBe("not_started");

    const highThetaLowStability: SkillState = {
      subtopic_id: SUB_LOGS,
      theta: 2.0, // sigmoid(2.0) = ~88%
      n: 5,
      last_seen_ms: now,
      stability_days: 4,
      inferred: false,
      needs_check: false,
    };
    expect(getMasteryBand(highThetaLowStability, now)).toBe("strong");

    const highThetaHighStability: SkillState = {
      ...highThetaLowStability,
      stability_days: DEFAULT_ENGINE_CONFIG.masteredS,
    };
    expect(getMasteryBand(highThetaHighStability, now)).toBe("mastered");
  });

  it("propagates credit to prerequisites on correct answer and flags check on wrong", () => {
    const states = new Map<string, SkillState>();
    const resOk = applyResponse(
      states,
      {
        id: "ev-5",
        item_id: itemMed.id,
        subtopic_id: SUB_LOGS,
        correct: true,
        idk: false,
        time_ms: 45_000,
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemMed,
      subtopicMap,
    );
    const prereqAfterOk = resOk.states.get(SUB_INDICES)!;
    expect(prereqAfterOk.theta).toBeGreaterThan(0);
    expect(prereqAfterOk.inferred).toBe(true);
    expect(prereqAfterOk.n).toBe(0);

    const resWrong = applyResponse(
      new Map(),
      {
        id: "ev-6",
        item_id: itemEasy.id,
        subtopic_id: SUB_LOGS,
        correct: false,
        idk: false,
        time_ms: 45_000,
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemEasy,
      subtopicMap,
    );
    const prereqAfterWrong = resWrong.states.get(SUB_INDICES)!;
    expect(prereqAfterWrong.needs_check).toBe(true);
    expect(prereqAfterWrong.theta).toBe(0); // never penalised on prereq
  });

  it("flags lucky guess and careless slip and halves K", () => {
    const lucky = applyResponse(
      new Map(),
      {
        id: "ev-7",
        item_id: itemHard.id,
        subtopic_id: SUB_LOGS,
        correct: true,
        idk: false,
        time_ms: 2_000, // < 0.25 * 60s = 15s, and P < 0.5 on difficulty 5
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemHard,
      subtopicMap,
    );
    expect(lucky.flags.luckyGuess).toBe(true);

    const normal = applyResponse(
      new Map(),
      {
        id: "ev-8",
        item_id: itemHard.id,
        subtopic_id: SUB_LOGS,
        correct: true,
        idk: false,
        time_ms: 45_000,
        context: "practice",
        created_at: "2026-12-28T10:00:00.000Z",
      },
      itemHard,
      subtopicMap,
    );
    expect(normal.flags.luckyGuess).toBe(false);
    expect(lucky.deltaTheta).toBeCloseTo(normal.deltaTheta * 0.5, 5);
  });

  it("replays events deterministically regardless of input order or duplicates", () => {
    const itemMap = new Map<string, ItemMeta>([
      [itemEasy.id, itemEasy],
      [itemMed.id, itemMed],
    ]);

    const e1: EngineResponse = {
      id: "e1",
      item_id: itemEasy.id,
      subtopic_id: SUB_LOGS,
      correct: true,
      idk: false,
      time_ms: 20_000,
      context: "diagnostic",
      created_at: "2026-12-28T09:00:00.000Z",
    };
    const e2: EngineResponse = {
      id: "e2",
      item_id: itemMed.id,
      subtopic_id: SUB_LOGS,
      correct: true,
      idk: false,
      time_ms: 30_000,
      context: "practice",
      created_at: "2026-12-29T09:00:00.000Z",
    };

    const forward = replayEvents([e1, e2], itemMap, subtopicMap);
    const reversedDuped = replayEvents([e2, e1, e2], itemMap, subtopicMap);

    expect(reversedDuped.get(SUB_LOGS)).toEqual(forward.get(SUB_LOGS));
  });
});
