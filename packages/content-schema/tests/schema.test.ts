import { describe, expect, it } from "vitest";
import {
  EngineConfigSchema,
  ItemSchema,
  ResponseEventSchema,
  SubjectSyllabusSchema,
} from "../src/index.js";

describe("content-schema", () => {
  it("validates a valid item", () => {
    const res = ItemSchema.safeParse({
      id: "MTH-QUAD-000123",
      subject: "MTH",
      subtopic_id: "MTH.ALG.QUAD_FORMULA",
      stem: "Solve $x^2 - 5x + 6 = 0$.",
      options: { A: "2, 3", B: "-2, -3", C: "1, 6", D: "-1, 6" },
      answer: "A",
      difficulty: 2,
      pool: "practice",
      explanation: {
        key_idea: "Factorise quadratic into two linear factors.",
        steps: ["Find two numbers that multiply to 6 and add to -5", "(x - 2)(x - 3) = 0"],
        why_not: { B: "Roots add to -5 instead of +5." },
        tip: "Check sum and product of roots.",
      },
      source: "ai_generated",
      status: "published",
      reviewed_by: "teacher-1",
    });

    expect(res.success).toBe(true);
  });

  it("rejects published item without reviewed_by", () => {
    const res = ItemSchema.safeParse({
      id: "MTH-QUAD-000124",
      subject: "MTH",
      subtopic_id: "MTH.ALG.QUAD_FORMULA",
      stem: "Solve $x^2 - 1 = 0$.",
      options: { A: "1, -1", B: "1, 1", C: "0, 1", D: "2, -2" },
      answer: "A",
      difficulty: 1,
      pool: "practice",
      explanation: {
        key_idea: "Difference of two squares.",
        steps: ["(x - 1)(x + 1) = 0"],
      },
      source: "ai_generated",
      status: "published",
      reviewed_by: null,
    });

    expect(res.success).toBe(false);
  });

  it("rejects item with mismatched subject and subtopic_id", () => {
    const res = ItemSchema.safeParse({
      id: "ENG-001",
      subject: "ENG",
      subtopic_id: "MTH.ALG.QUAD_FORMULA",
      stem: "Choose the right option.",
      options: { A: "a", B: "b", C: "c", D: "d" },
      answer: "A",
      difficulty: 2,
      pool: "practice",
      explanation: {
        key_idea: "Sample idea",
        steps: ["Step 1"],
      },
      source: "human_authored",
      status: "draft",
    });

    expect(res.success).toBe(false);
  });

  it("enforces idk rule on ResponseEvent", () => {
    const bad = ResponseEventSchema.safeParse({
      id: "550e8400-e29b-41d4-a716-446655440000",
      user_id: "user-1",
      item_id: "MTH-QUAD-000123",
      subtopic_id: "MTH.ALG.QUAD_FORMULA",
      choice: "A",
      correct: false,
      idk: true,
      time_ms: 4200,
      context: "diagnostic",
      session_id: "sess-1",
      created_at: "2026-12-28T20:00:00.000Z",
      device_id: "dev-1",
    });
    expect(bad.success).toBe(false);

    const good = ResponseEventSchema.safeParse({
      id: "550e8400-e29b-41d4-a716-446655440000",
      user_id: "user-1",
      item_id: "MTH-QUAD-000123",
      subtopic_id: "MTH.ALG.QUAD_FORMULA",
      choice: null,
      correct: false,
      idk: true,
      time_ms: 4200,
      context: "diagnostic",
      session_id: "sess-1",
      created_at: "2026-12-28T20:00:00.000Z",
      device_id: "dev-1",
    });
    expect(good.success).toBe(true);
  });

  it("validates syllabus weight sum", () => {
    const res = SubjectSyllabusSchema.safeParse({
      subject: "MTH",
      name: "Mathematics",
      exam_question_count: 40,
      version: 1,
      topics: [
        {
          id: "MTH.ALG",
          subject: "MTH",
          name: "Algebra",
          order: 1,
          subtopics: [
            {
              id: "MTH.ALG.LINEAR",
              topic_id: "MTH.ALG",
              name: "Linear equations",
              objectives: ["Solve linear equations in one variable"],
              jamb_weight: 0.6,
              prereqs: [],
            },
            {
              id: "MTH.ALG.QUADRATICS",
              topic_id: "MTH.ALG",
              name: "Quadratic equations",
              objectives: ["Solve quadratic equations by factorisation or formula"],
              jamb_weight: 0.4,
              prereqs: ["MTH.ALG.LINEAR"],
            },
          ],
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it("parses default EngineConfig", () => {
    const cfg = EngineConfigSchema.parse({});
    expect(cfg.guessingFloorC).toBe(0.2);
    expect(cfg.masteredM).toBe(80);
  });
});
