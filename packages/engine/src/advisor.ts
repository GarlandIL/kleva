import {
  ELDS_STATES,
  type CourseFaculty,
  type CourseRequirement,
  type Institution,
  type InstitutionType,
  type NigerianState,
  type NigerianZone,
  type SubjectCode,
} from "@kleva/content-schema";
import { getDefaultCombinationForCourse } from "./courses.js";

export type QuotaBracket =
  | "catchment"
  | "elds"
  | "merit"
  | "indigene"
  | "open_merit";

export const QUOTA_LABELS: Record<QuotaBracket, string> = {
  catchment: "Catchment Eligible (35% quota)",
  elds: "ELDS Eligible (20% quota)",
  merit: "Merit Quota (45%)",
  indigene: "State Indigene Priority",
  open_merit: "Open Merit",
};

export type CareerAreaId =
  | "tech"
  | "health"
  | "engineering"
  | "law_media"
  | "business"
  | "sciences_agri"
  | "education";

export interface CareerAreaOption {
  id: CareerAreaId;
  label: string;
  faculties: readonly CourseFaculty[];
  keywordHint: string;
}

export const CAREER_AREAS: readonly CareerAreaOption[] = [
  {
    id: "tech",
    label: "Tech & Computing",
    faculties: ["Engineering & Technology", "Sciences"],
    keywordHint: "Software, Cybersecurity, Data & Analytics",
  },
  {
    id: "health",
    label: "Medical & Health",
    faculties: ["Health Sciences"],
    keywordHint: "Medicine, Dentistry, Nursing, Pharmacy, Public Health",
  },
  {
    id: "engineering",
    label: "Engineering & Design",
    faculties: ["Engineering & Technology", "Agriculture & Environmental"],
    keywordHint: "Civil, Electrical, Mechanical, Petroleum, Architecture",
  },
  {
    id: "law_media",
    label: "Law, Media & Politics",
    faculties: ["Arts & Law", "Social & Management Sciences"],
    keywordHint: "Law, Mass Communication, International Relations",
  },
  {
    id: "business",
    label: "Business & Finance",
    faculties: ["Social & Management Sciences"],
    keywordHint: "Accounting, Economics, Business Administration",
  },
  {
    id: "sciences_agri",
    label: "Sciences & Agriculture",
    faculties: ["Sciences", "Agriculture & Environmental"],
    keywordHint: "Microbiology, Biochemistry, Chemistry, Agriculture",
  },
  {
    id: "education",
    label: "Teaching & Education",
    faculties: ["Education"],
    keywordHint: "Science, Technical & Academic Education",
  },
];

export function determineQuotaBracket(
  stateOfOrigin: NigerianState | null | undefined,
  institution: Institution,
): QuotaBracket {
  if (institution.type === "Private") {
    return "open_merit";
  }
  if (!stateOfOrigin) {
    return "merit";
  }
  if (institution.type === "State") {
    return institution.state === stateOfOrigin ? "indigene" : "merit";
  }
  if (
    institution.national_catchment ||
    institution.catchment_states.includes(stateOfOrigin)
  ) {
    return "catchment";
  }
  if (ELDS_STATES.has(stateOfOrigin)) {
    return "elds";
  }
  return "merit";
}

export interface ResolvedInstitutionRule {
  institution: Institution;
  quotaBracket: QuotaBracket;
  quotaLabel: string;
  targetCutoff: number;
  meritCutoff: number;
  catchmentCutoff: number;
  eldsCutoff: number;
  specialConsideration: string | null;
  olevelNote: string | null;
  effectiveCourse: CourseRequirement;
}

export function resolveInstitutionCourseRule(
  course: CourseRequirement,
  institution: Institution,
  stateOfOrigin?: NigerianState | null,
): ResolvedInstitutionRule {
  const override = institution.course_overrides.find(
    (ov) => ov.course_id === course.id,
  );
  const meritCutoff = Math.min(
    360,
    Math.max(
      course.cutoff_min,
      override?.merit_cutoff ?? course.cutoff_competitive + institution.merit_offset,
    ),
  );
  const catchmentCutoff = Math.max(
    course.cutoff_min,
    override?.catchment_cutoff ?? meritCutoff - 15,
  );
  const eldsCutoff = Math.max(
    course.cutoff_min,
    override?.elds_cutoff ?? meritCutoff - 25,
  );

  const quotaBracket = determineQuotaBracket(stateOfOrigin, institution);
  let targetCutoff = meritCutoff;
  if (quotaBracket === "catchment" || quotaBracket === "indigene") {
    targetCutoff = catchmentCutoff;
  } else if (quotaBracket === "elds") {
    targetCutoff = eldsCutoff;
  }

  let effectiveCourse = course;
  if (override?.compulsory_subjects || override?.elective_options) {
    const compulsory = override.compulsory_subjects ?? course.compulsory_subjects;
    const remainingSlotsNeeded = Math.max(0, 4 - compulsory.length);
    const updatedSlots =
      remainingSlotsNeeded === 0
        ? []
        : course.elective_slots.slice(0, remainingSlotsNeeded).map((slot, index) =>
            index === 0 && override.elective_options
              ? { ...slot, options: override.elective_options }
              : slot,
          );
    effectiveCourse = {
      ...course,
      compulsory_subjects: compulsory,
      elective_slots: updatedSlots,
    };
  }

  return {
    institution,
    quotaBracket,
    quotaLabel: QUOTA_LABELS[quotaBracket],
    targetCutoff,
    meritCutoff,
    catchmentCutoff,
    eldsCutoff,
    specialConsideration: override?.special_consideration ?? null,
    olevelNote: override?.olevel_note ?? null,
    effectiveCourse,
  };
}

export interface MissingUniversityHint {
  institution: Institution;
  alternativeCourses: CourseRequirement[];
}

export interface UniversityCourseSearchResult {
  offering: ResolvedInstitutionRule[];
  missingSearched: MissingUniversityHint[];
}

export function getUniversitiesForCourse(params: {
  course: CourseRequirement;
  institutions: readonly Institution[];
  allCourses: readonly CourseRequirement[];
  stateOfOrigin?: NigerianState | null;
  typeFilter?: InstitutionType | "All";
  zoneFilter?: NigerianZone | "All";
  query?: string;
}): UniversityCourseSearchResult {
  const {
    course,
    institutions,
    allCourses,
    stateOfOrigin,
    typeFilter = "All",
    zoneFilter = "All",
    query = "",
  } = params;
  const q = query.trim().toLowerCase();

  const filteredByFacet = institutions.filter((inst) => {
    if (typeFilter !== "All" && inst.type !== typeFilter) return false;
    if (zoneFilter !== "All" && inst.zone !== zoneFilter) return false;
    if (q) {
      const hit =
        inst.name.toLowerCase().includes(q) ||
        inst.short_name.toLowerCase().includes(q) ||
        inst.state.toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const offering = filteredByFacet
    .filter((inst) => inst.offers_course_ids.includes(course.id))
    .map((inst) => resolveInstitutionCourseRule(course, inst, stateOfOrigin))
    .sort((a, b) => {
      // Surface Catchment / Indigene / ELDS advantage first when State of Origin is set
      const quotaScore = (br: QuotaBracket) =>
        br === "catchment" || br === "indigene" ? 0 : br === "elds" ? 1 : 2;
      const diff = quotaScore(a.quotaBracket) - quotaScore(b.quotaBracket);
      return diff !== 0 ? diff : a.targetCutoff - b.targetCutoff;
    });

  const missingSearched: MissingUniversityHint[] = q
    ? filteredByFacet
        .filter((inst) => !inst.offers_course_ids.includes(course.id))
        .slice(0, 3)
        .map((inst) => {
          const offered = allCourses.filter((c) => inst.offers_course_ids.includes(c.id));
          const sameFaculty = offered.filter((c) => c.faculty === course.faculty);
          const alternativeCourses = (sameFaculty.length > 0 ? sameFaculty : offered).slice(
            0,
            3,
          );
          return { institution: inst, alternativeCourses };
        })
    : [];

  return { offering, missingSearched };
}

export type RecommendationTier = "Best Match" | "Ambitious Target" | "Smart Alternative";

export interface CoursePathRecommendation {
  course: CourseRequirement;
  tier: RecommendationTier;
  suggestedSubjects: SubjectCode[];
  topInstitutions: ResolvedInstitutionRule[];
  reason: string;
}

const MATHS_HEAVY_COURSE_IDS = new Set([
  "ENGR_GEN",
  "PET_ENGR",
  "CSC",
  "CYBER_SEC",
  "ARCH",
  "IND_CHM",
  "ACC",
  "ECO",
  "BUS_ADMIN",
  "STATISTICS",
]);

export type BudgetTierPreference = "any" | "federal_low" | "state_moderate" | "private";
export type CalendarPriority = "any" | "steady";

export function recommendPathsFromProfile(params: {
  careerAreas: readonly CareerAreaId[];
  strongSubjects: readonly SubjectCode[];
  olevelMathsOk: boolean;
  olevelEnglishOk?: boolean;
  preferredTier: InstitutionType | "Any";
  budgetTier?: BudgetTierPreference;
  calendarPriority?: CalendarPriority;
  relocateOk?: boolean;
  stateOfOrigin?: NigerianState | null;
  courses: readonly CourseRequirement[];
  institutions: readonly Institution[];
}): CoursePathRecommendation[] {
  const {
    careerAreas,
    strongSubjects,
    olevelMathsOk,
    preferredTier,
    budgetTier = "any",
    calendarPriority = "any",
    relocateOk = true,
    stateOfOrigin,
    courses,
    institutions,
  } = params;

  const selectedCareerFaculties = new Set<CourseFaculty>(
    CAREER_AREAS.filter((c) => careerAreas.includes(c.id)).flatMap((c) => c.faculties),
  );

  const scopedInstitutions = institutions.filter((inst) => {
    if (preferredTier !== "Any" && inst.type !== preferredTier) return false;
    if (budgetTier === "federal_low" && inst.type !== "Federal") return false;
    if (budgetTier === "state_moderate" && inst.type === "Private") return false;
    if (budgetTier === "private" && inst.type !== "Private") return false;
    return true;
  });
  const instPool = scopedInstitutions.length > 0 ? scopedInstitutions : institutions;

  const scored = courses
    .filter((course) => (olevelMathsOk ? true : !MATHS_HEAVY_COURSE_IDS.has(course.id)))
    .map((course) => {
      const offering = instPool
        .filter((inst) => inst.offers_course_ids.includes(course.id))
        .map((inst) => resolveInstitutionCourseRule(course, inst, stateOfOrigin))
        .sort((a, b) => {
          const bonus = (r: ResolvedInstitutionRule) => {
            let pts =
              r.quotaBracket === "catchment" || r.quotaBracket === "indigene"
                ? relocateOk
                  ? -18
                  : -35
                : r.quotaBracket === "elds"
                  ? -12
                  : 0;
            if (calendarPriority === "steady" && r.institution.calendar_stability === "high") {
              pts -= 22;
            }
            return pts;
          };
          return a.targetCutoff + bonus(a) - (b.targetCutoff + bonus(b));
        });

      const suggested = getDefaultCombinationForCourse(course);
      const compulsoryHits = course.compulsory_subjects.filter(
        (s) => s !== "ENG" && strongSubjects.includes(s),
      ).length;
      const electiveHits = course.elective_slots.filter((slot) =>
        slot.options.some((opt) => strongSubjects.includes(opt)),
      ).length;
      const facultyHit =
        selectedCareerFaculties.size === 0 || selectedCareerFaculties.has(course.faculty)
          ? 2
          : 0;

      // Refine suggested electives to reflect student's strong subjects when allowed
      const alignedSubjects: SubjectCode[] = [...course.compulsory_subjects];
      for (const slot of course.elective_slots) {
        const preferred =
          slot.options.find(
            (opt) => strongSubjects.includes(opt) && !alignedSubjects.includes(opt),
          ) ?? slot.options.find((opt) => !alignedSubjects.includes(opt));
        if (preferred) alignedSubjects.push(preferred);
      }

      const score = compulsoryHits * 3 + electiveHits * 2 + facultyHit;
      return {
        course,
        score,
        compulsoryHits,
        electiveHits,
        facultyHit,
        offering,
        suggestedSubjects: alignedSubjects.length === 4 ? alignedSubjects : suggested,
      };
    })
    .filter((entry) => entry.offering.length > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.course.cutoff_competitive - b.course.cutoff_competitive;
    });

  const top = scored.slice(0, 5);
  return top.map((entry, idx) => {
    let tier: RecommendationTier = "Smart Alternative";
    if (idx === 0) {
      tier = "Best Match";
    } else if (entry.course.cutoff_competitive >= 235) {
      tier = "Ambitious Target";
    } else if (idx <= 2) {
      tier = "Best Match";
    }

    const quotaHit = entry.offering.find(
      (r) => r.quotaBracket === "catchment" || r.quotaBracket === "elds" || r.quotaBracket === "indigene",
    );
    const steadyHit = entry.offering.find(
      (r) => r.institution.calendar_stability === "high",
    );
    const matchedNames = entry.suggestedSubjects.filter((s) => s !== "ENG");
    const highlights: string[] = [];
    if (quotaHit) {
      highlights.push(`Strong quota fit via ${quotaHit.institution.short_name} (${quotaHit.quotaLabel})`);
    }
    if (calendarPriority === "steady" && steadyHit) {
      highlights.push(`${steadyHit.institution.short_name} keeps a steady academic calendar`);
    }
    const detailSuffix = highlights.length > 0 ? ` ${highlights.join("; ")}.` : "";

    const reason =
      entry.score > 0
        ? `Matches your strengths with ${matchedNames.join(" + ")} and ${entry.offering.length} indexed universities.${detailSuffix}`
        : `Accessible pathway requiring ${matchedNames.join(" + ")} across ${entry.offering.length} universities.${detailSuffix}`;

    return {
      course: entry.course,
      tier,
      suggestedSubjects: entry.suggestedSubjects,
      topInstitutions: entry.offering.slice(0, 3),
      reason,
    };
  });
}

export type UniversityFitLevel = "safety" | "target" | "reach";

export interface UniversityFitAssessment {
  rule: ResolvedInstitutionRule;
  fit: UniversityFitLevel;
  gap: number;
}

export function assessUniversityFit(params: {
  predictedScore: number;
  course: CourseRequirement;
  institutions: readonly Institution[];
  stateOfOrigin?: NigerianState | null;
}): UniversityFitAssessment[] {
  const { predictedScore, course, institutions, stateOfOrigin } = params;
  return institutions
    .filter((inst) => inst.offers_course_ids.includes(course.id))
    .map((inst) => {
      const rule = resolveInstitutionCourseRule(course, inst, stateOfOrigin);
      const gap = rule.targetCutoff - predictedScore;
      let fit: UniversityFitLevel = "target";
      if (gap <= -10) fit = "safety";
      else if (gap > 18) fit = "reach";
      return { rule, fit, gap };
    });
}
