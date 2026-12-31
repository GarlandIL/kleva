import { describe, expect, it } from "vitest";
import type { CourseRequirement } from "@kleva/content-schema";
import {
  calculateAdmissionAggregate,
  computePacingMetrics,
  findEligibleCourses,
  getDefaultCombinationForCourse,
  selectShuffledPoolItems,
  validateSubjectCombination,
} from "../src/index.js";

const mockCourses: CourseRequirement[] = [
  {
    id: "MBBS",
    name: "Medicine & Surgery",
    faculty: "Health Sciences",
    compulsory_subjects: ["ENG", "PHY", "CHM", "BIO"],
    elective_slots: [],
    olevel_requirements: ["English", "Maths", "Physics", "Chemistry", "Biology"],
    cutoff_min: 200,
    cutoff_competitive: 255,
    cutoff_premier: 280,
    notes: "Standard medical sciences combination.",
  },
  {
    id: "LAW",
    name: "Law",
    faculty: "Arts & Law",
    compulsory_subjects: ["ENG", "LIT"],
    elective_slots: [
      { label: "2nd Arts", options: ["GOV", "HIS"] },
      { label: "3rd Arts", options: ["CRS", "IRS", "ECO"] },
    ],
    olevel_requirements: ["English", "Literature", "Government"],
    cutoff_min: 200,
    cutoff_competitive: 240,
    cutoff_premier: 265,
    notes: "Literature is compulsory.",
  },
];

describe("shuffled pool, pacing, and course guidance", () => {
  it("prioritizes unseen items before repeating seen items", () => {
    const items = [
      { id: "q1", pool: "practice" as const },
      { id: "q2", pool: "practice" as const },
      { id: "q3", pool: "practice" as const },
      { id: "q4", pool: "practice" as const },
    ];
    const seen = new Set(["q1", "q2"]);
    const picked = selectShuffledPoolItems({
      items,
      seenItemIds: seen,
      count: 3,
      seed: 42,
    });

    expect(picked.map((p) => p.id).slice(0, 2).sort()).toEqual(["q3", "q4"]);
    expect(picked).toHaveLength(3);
  });

  it("computes pacing metrics against 40s UTME benchmark", () => {
    const stats = computePacingMetrics([
      {
        id: "r1",
        item_id: "i1",
        subtopic_id: "MTH.NUM.INDICES",
        correct: true,
        idk: false,
        time_ms: 30_000,
        context: "practice",
        created_at: "2026-12-31T10:00:00.000Z",
      },
      {
        id: "r2",
        item_id: "i2",
        subtopic_id: "MTH.CALC.DIFFERENTIATION",
        correct: false,
        idk: false,
        time_ms: 70_000,
        context: "practice",
        created_at: "2026-12-31T10:02:00.000Z",
      },
    ]);

    expect(stats.avg_seconds_per_question).toBe(50);
    expect(stats.slow_ratio).toBe(0.5);
    expect(stats.slowest_topics[0]!.subtopic_id).toBe("MTH.CALC.DIFFERENTIATION");
  });

  it("validates IBASS combinations, reverse matches courses, and computes aggregate", () => {
    const badMed = validateSubjectCombination(mockCourses[0]!, [
      "ENG",
      "MTH",
      "CHM",
      "PHY",
    ]);
    expect(badMed.valid).toBe(false);
    expect(badMed.missingCompulsory).toEqual(["BIO"]);

    const lawCombo = getDefaultCombinationForCourse(mockCourses[1]!);
    expect(lawCombo).toEqual(["ENG", "LIT", "GOV", "CRS"]);

    const eligible = findEligibleCourses(mockCourses, ["ENG", "LIT", "GOV", "CRS"]);
    expect(eligible.map((c) => c.id)).toEqual(["LAW"]);

    const agg = calculateAdmissionAggregate({
      utmeScore: 280,
      postUtmeScore: 70,
      olevelGrades: ["A1", "B2", "B3", "B3", "C4"],
    });
    expect(agg.utmeComponent).toBe(35);
    expect(agg.postUtmeComponent).toBe(21);
    expect(agg.totalAggregate).toBeGreaterThan(70);
  });
});
