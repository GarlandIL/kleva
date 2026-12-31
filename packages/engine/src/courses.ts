import type { CourseRequirement, SubjectCode } from "@kleva/content-schema";

export type OLevelGrade = "A1" | "B2" | "B3" | "C4" | "C5" | "C6";

export const OLEVEL_GRADE_POINTS: Record<OLevelGrade, number> = {
  A1: 4.0,
  B2: 3.6,
  B3: 3.2,
  C4: 2.8,
  C5: 2.4,
  C6: 2.0,
};

export interface CombinationCheckResult {
  valid: boolean;
  missingCompulsory: SubjectCode[];
  unmatchedSlots: string[];
}

export function validateSubjectCombination(
  course: CourseRequirement,
  selectedSubjects: readonly SubjectCode[],
): CombinationCheckResult {
  const uniqueSelected = Array.from(new Set(selectedSubjects));
  const missingCompulsory = course.compulsory_subjects.filter(
    (s) => !uniqueSelected.includes(s),
  );

  // Greedily verify remaining selected subjects satisfy every elective slot
  const remaining = uniqueSelected.filter(
    (s) => !course.compulsory_subjects.includes(s),
  );
  const unmatchedSlots: string[] = [];

  for (const slot of course.elective_slots) {
    const matchIndex = remaining.findIndex((s) => slot.options.includes(s));
    if (matchIndex === -1) {
      unmatchedSlots.push(slot.label);
    } else {
      remaining.splice(matchIndex, 1);
    }
  }

  return {
    valid:
      uniqueSelected.length === 4 &&
      missingCompulsory.length === 0 &&
      unmatchedSlots.length === 0,
    missingCompulsory,
    unmatchedSlots,
  };
}

export function getDefaultCombinationForCourse(
  course: CourseRequirement,
): SubjectCode[] {
  const chosen: SubjectCode[] = [...course.compulsory_subjects];
  for (const slot of course.elective_slots) {
    const pick = slot.options.find((opt) => !chosen.includes(opt));
    if (pick) chosen.push(pick);
  }
  return chosen.slice(0, 4);
}

export function findEligibleCourses(
  courses: readonly CourseRequirement[],
  selectedSubjects: readonly SubjectCode[],
): CourseRequirement[] {
  return courses.filter(
    (course) => validateSubjectCombination(course, selectedSubjects).valid,
  );
}

export interface AggregateInput {
  utmeScore: number;
  postUtmeScore: number; // out of 100
  olevelGrades: readonly OLevelGrade[]; // 5 relevant credits
}

export interface AggregateResult {
  utmeComponent: number; // max 50
  postUtmeComponent: number; // max 30
  olevelComponent: number; // max 20
  totalAggregate: number; // max 100
}

export function calculateAdmissionAggregate({
  utmeScore,
  postUtmeScore,
  olevelGrades,
}: AggregateInput): AggregateResult {
  const clampedUtme = Math.max(0, Math.min(400, utmeScore));
  const clampedPost = Math.max(0, Math.min(100, postUtmeScore));
  const grades = olevelGrades.slice(0, 5);
  const gradeSum = grades.reduce((sum, g) => sum + OLEVEL_GRADE_POINTS[g], 0);
  const maxPoints = Math.max(1, grades.length) * 4.0;

  const utmeComponent = Math.round(((clampedUtme / 400) * 50) * 10) / 10;
  const postUtmeComponent = Math.round(((clampedPost / 100) * 30) * 10) / 10;
  const olevelComponent =
    grades.length > 0 ? Math.round(((gradeSum / maxPoints) * 20) * 10) / 10 : 0;

  return {
    utmeComponent,
    postUtmeComponent,
    olevelComponent,
    totalAggregate:
      Math.round((utmeComponent + postUtmeComponent + olevelComponent) * 10) / 10,
  };
}
