import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CourseCatalogSchema,
  InstitutionCatalogSchema,
} from "@kleva/content-schema";
import {
  assessUniversityFit,
  computePrescribedStudyRange,
  determineQuotaBracket,
  getUniversitiesForCourse,
  recommendPathsFromProfile,
  resolveInstitutionCourseRule,
} from "../src/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const coursesCatalog = CourseCatalogSchema.parse(
  JSON.parse(readFileSync(resolve(__dirname, "../../../content/courses/ibass.json"), "utf8")),
);
const institutionsCatalog = InstitutionCatalogSchema.parse(
  JSON.parse(
    readFileSync(resolve(__dirname, "../../../content/courses/institutions.json"), "utf8"),
  ),
);

const courses = coursesCatalog.courses;
const institutions = institutionsCatalog.institutions;
const unilag = institutions.find((i) => i.id === "UNILAG")!;
const oau = institutions.find((i) => i.id === "OAU")!;
const lasu = institutions.find((i) => i.id === "LASU")!;
const covenant = institutions.find((i) => i.id === "COVENANT")!;
const uniabuja = institutions.find((i) => i.id === "UNIABUJA")!;
const cscCourse = courses.find((c) => c.id === "CSC")!;
const petCourse = courses.find((c) => c.id === "PET_ENGR")!;

describe("advisor: Nigerian university quota, catchment, and IBASS rules", () => {
  it("resolves Catchment (35%), ELDS (20%), Merit (45%), State Indigene, and Open Merit accurately", () => {
    expect(determineQuotaBracket("Ondo", unilag)).toBe("catchment");
    expect(determineQuotaBracket("Rivers", unilag)).toBe("elds");
    expect(determineQuotaBracket("Anambra", unilag)).toBe("merit");
    expect(determineQuotaBracket("Lagos", lasu)).toBe("indigene");
    expect(determineQuotaBracket("Ogun", lasu)).toBe("merit");
    expect(determineQuotaBracket("Rivers", covenant)).toBe("open_merit");
    expect(determineQuotaBracket("Imo", uniabuja)).toBe("catchment");
  });

  it("enforces university-specific IBASS subject overrides and quota cutoffs", () => {
    const unilagCatchment = resolveInstitutionCourseRule(cscCourse, unilag, "Ogun");
    expect(unilagCatchment.effectiveCourse.compulsory_subjects).toEqual([
      "ENG",
      "MTH",
      "PHY",
      "CHM",
    ]);
    expect(unilagCatchment.effectiveCourse.elective_slots).toEqual([]);
    expect(unilagCatchment.targetCutoff).toBe(250);

    const oauCatchment = resolveInstitutionCourseRule(cscCourse, oau, "Ogun");
    expect(oauCatchment.effectiveCourse.compulsory_subjects).toEqual([
      "ENG",
      "MTH",
      "PHY",
    ]);
    expect(oauCatchment.effectiveCourse.elective_slots[0]?.options).toContain("ECO");
  });

  it("flags universities that do not offer a searched course and suggests alternatives there", () => {
    const res = getUniversitiesForCourse({
      course: petCourse,
      institutions,
      allCourses: courses,
      stateOfOrigin: "Lagos",
      query: "LASU",
    });
    expect(res.offering).toHaveLength(0);
    expect(res.missingSearched).toHaveLength(1);
    expect(res.missingSearched[0]?.institution.id).toBe("LASU");
    expect(res.missingSearched[0]?.alternativeCourses.length).toBeGreaterThan(0);
  });

  it("filters out maths-heavy courses when candidate expects weak O'Level Maths and highlights quota advantage", () => {
    const recs = recommendPathsFromProfile({
      careerAreas: ["law_media"],
      strongSubjects: ["LIT", "GOV", "CRS"],
      olevelMathsOk: false,
      preferredTier: "Any",
      stateOfOrigin: "Ondo",
      courses,
      institutions,
    });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs.some((r) => r.course.id === "ACC" || r.course.id === "CSC")).toBe(false);
    expect(recs.some((r) => r.course.id === "LAW" || r.course.id === "MASS_COMM")).toBe(true);
  });

  it("evaluates university fit as safety, target, or reach against quota cutoffs", () => {
    const fitList = assessUniversityFit({
      predictedScore: 242,
      course: cscCourse,
      institutions: [unilag, lasu],
      stateOfOrigin: "Lagos",
    });
    const unilagFit = fitList.find((f) => f.rule.institution.id === "UNILAG")!;
    const lasuFit = fitList.find((f) => f.rule.institution.id === "LASU")!;
    expect(unilagFit.fit).toBe("target"); // 250 catchment target vs 242 (+8 gap)
    expect(lasuFit.fit).toBe("safety"); // 215 indigene target vs 242 (-27 gap)
  });
});

describe("studyPlan: data-driven prescribed daily study range", () => {
  it("prescribes higher daily minutes for larger score gaps and slow speed, and flags tight constraints", () => {
    const heavy = computePrescribedStudyRange({
      currentScoreMid: 195,
      targetScore: 270,
      weakSubtopicCount: 9,
      developingSubtopicCount: 4,
      unseenSubtopicCount: 6,
      avgSecondsPerQuestion: 55,
      weeksToExam: 6,
      constrainedMinutesPerDay: 25,
    });

    const light = computePrescribedStudyRange({
      currentScoreMid: 235,
      targetScore: 245,
      weakSubtopicCount: 2,
      developingSubtopicCount: 3,
      unseenSubtopicCount: 0,
      avgSecondsPerQuestion: 34,
      weeksToExam: 10,
    });

    expect(heavy.minMinutesPerDay).toBeGreaterThan(light.minMinutesPerDay);
    expect(
      heavy.stageSplit.warmUp +
        heavy.stageSplit.mainFocus +
        heavy.stageSplit.memoryReview +
        heavy.stageSplit.stretch,
    ).toBe(heavy.recommendedMinutes);
    expect(heavy.constraintRealityCheck).not.toBeNull();
    expect(light.constraintRealityCheck).toBeNull();
  });
});
