import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  GraduationCap,
  Info,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  NIGERIAN_STATES,
  NIGERIAN_ZONES,
  type CourseFaculty,
  type CourseRequirement,
  type InstitutionType,
  type NigerianState,
  type NigerianZone,
  type SubjectCode,
} from "@kleva/content-schema";
import {
  CAREER_AREAS,
  findEligibleCourses,
  getDefaultCombinationForCourse,
  getUniversitiesForCourse,
  recommendPathsFromProfile,
  resolveInstitutionCourseRule,
  validateSubjectCombination,
  type BudgetTierPreference,
  type CalendarPriority,
  type CareerAreaId,
} from "@kleva/engine";
import { KlevaLogo } from "../components/KlevaLogo";
import {
  IBASS_COURSES,
  NIGERIAN_INSTITUTIONS,
  SUBJECT_CATALOG,
  SUBJECT_NAME_MAP,
} from "../data/catalog";
import {
  fetchGroundedAdvisorNotes,
  type GroundedAdviceResponse,
} from "../lib/aiAdvisor";
import { useKlevaStore } from "../store/useKlevaStore";

type SetupStep =
  | "intent"
  | "course"
  | "universities"
  | "discover_input"
  | "discover_results"
  | "subjects"
  | "plan";

const FACULTY_CHIPS: readonly ("All" | CourseFaculty)[] = [
  "All",
  "Health Sciences",
  "Engineering & Technology",
  "Sciences",
  "Social & Management Sciences",
  "Arts & Law",
  "Agriculture & Environmental",
  "Education",
];

const EXAM_HORIZONS = [
  { label: "~4 weeks", weeks: 4 },
  { label: "~8 weeks", weeks: 8 },
  { label: "12+ weeks", weeks: 14 },
];

export function OnboardingScreen() {
  const navigate = useNavigate();
  const {
    hasCompletedSetup,
    studentName: storedName,
    targetCourseId: storedCourseId,
    targetInstitutionIds: storedInstIds,
    stateOfOrigin: storedState,
    selectedSubjects: storedSubjects,
    targetScore: storedTarget,
    saveSetup,
  } = useKlevaStore();

  const [step, setStep] = useState<SetupStep>("intent");
  const [navDir, setNavDir] = useState<"forward" | "back">("forward");
  const [name, setName] = useState(storedName);
  const [courseQuery, setCourseQuery] = useState("");
  const [facultyFilter, setFacultyFilter] = useState<"All" | CourseFaculty>("All");
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    storedCourseId ?? "CSC",
  );
  const [stateOfOrigin, setStateOfOrigin] = useState<NigerianState | null>(storedState);
  const [instTypeFilter, setInstTypeFilter] = useState<InstitutionType | "All">("All");
  const [instZoneFilter, setInstZoneFilter] = useState<NigerianZone | "All">("All");
  const [instQuery, setInstQuery] = useState("");
  const [showAllUnis, setShowAllUnis] = useState(false);
  const [selectedInstIds, setSelectedInstIds] = useState<string[]>(storedInstIds);

  // Discovery Wizard state
  const [careerAreas, setCareerAreas] = useState<CareerAreaId[]>(["tech"]);
  const [strongSubjects, setStrongSubjects] = useState<SubjectCode[]>([
    "MTH",
    "PHY",
    "CHM",
  ]);
  const [olevelMathsOk, setOlevelMathsOk] = useState(true);
  const [preferredTier, setPreferredTier] = useState<InstitutionType | "Any">("Any");
  const [budgetTier, setBudgetTier] = useState<BudgetTierPreference>("any");
  const [calendarPriority, setCalendarPriority] = useState<CalendarPriority>("any");
  const [relocateOk, setRelocateOk] = useState(true);
  const [aiAdvice, setAiAdvice] = useState<GroundedAdviceResponse | null>(null);

  function goToStep(next: SetupStep, direction: "forward" | "back" = "forward") {
    setNavDir(direction);
    setStep(next);
  }

  // Plan confirmation state
  const [subjects, setSubjects] = useState<SubjectCode[]>(
    storedSubjects.length === 4 ? storedSubjects : ["ENG", "MTH", "PHY", "CHM"],
  );
  const [targetScore, setTargetScore] = useState(storedTarget);
  const [weeksToExam, setWeeksToExam] = useState(8);
  const [saving, setSaving] = useState(false);

  const selectedCourse: CourseRequirement | undefined = useMemo(
    () => IBASS_COURSES.find((c) => c.id === selectedCourseId),
    [selectedCourseId],
  );

  const selectedInstitutions = useMemo(
    () => NIGERIAN_INSTITUTIONS.filter((i) => selectedInstIds.includes(i.id)),
    [selectedInstIds],
  );

  const primaryRule = useMemo(() => {
    const inst = selectedInstitutions[0];
    if (!selectedCourse || !inst) return null;
    return resolveInstitutionCourseRule(selectedCourse, inst, stateOfOrigin);
  }, [selectedCourse, selectedInstitutions, stateOfOrigin]);

  const effectiveCourse = primaryRule?.effectiveCourse ?? selectedCourse;

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    return IBASS_COURSES.filter((c) => {
      if (facultyFilter !== "All" && c.faculty !== facultyFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) || c.faculty.toLowerCase().includes(q)
      );
    });
  }, [courseQuery, facultyFilter]);

  const offeringCountByCourse = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of IBASS_COURSES) {
      counts.set(
        c.id,
        NIGERIAN_INSTITUTIONS.filter((inst) => inst.offers_course_ids.includes(c.id))
          .length,
      );
    }
    return counts;
  }, []);

  const universitySearch = useMemo(() => {
    if (!selectedCourse) return { offering: [], missingSearched: [] };
    return getUniversitiesForCourse({
      course: selectedCourse,
      institutions: NIGERIAN_INSTITUTIONS,
      allCourses: IBASS_COURSES,
      stateOfOrigin,
      typeFilter: instTypeFilter,
      zoneFilter: instZoneFilter,
      query: instQuery,
    });
  }, [selectedCourse, stateOfOrigin, instTypeFilter, instZoneFilter, instQuery]);

  const recommendations = useMemo(
    () =>
      recommendPathsFromProfile({
        careerAreas,
        strongSubjects,
        olevelMathsOk,
        preferredTier,
        budgetTier,
        calendarPriority,
        relocateOk,
        stateOfOrigin,
        courses: IBASS_COURSES,
        institutions: NIGERIAN_INSTITUTIONS,
      }),
    [
      careerAreas,
      strongSubjects,
      olevelMathsOk,
      preferredTier,
      budgetTier,
      calendarPriority,
      relocateOk,
      stateOfOrigin,
    ],
  );

  useEffect(() => {
    if (step !== "discover_results" || recommendations.length === 0) return;
    let active = true;
    void fetchGroundedAdvisorNotes({
      studentName: name,
      stateOfOrigin,
      budgetTier,
      calendarPriority,
      strongSubjects,
      recommendations,
    }).then((res) => {
      if (active) setAiAdvice(res);
    });
    return () => {
      active = false;
    };
  }, [
    step,
    name,
    stateOfOrigin,
    budgetTier,
    calendarPriority,
    strongSubjects,
    recommendations,
  ]);

  const comboCheck = useMemo(() => {
    if (!effectiveCourse) return null;
    return validateSubjectCombination(effectiveCourse, subjects);
  }, [effectiveCourse, subjects]);

  const eligibleFromSubjects = useMemo(
    () => findEligibleCourses(IBASS_COURSES, subjects),
    [subjects],
  );

  function chooseCourse(course: CourseRequirement) {
    setSelectedCourseId(course.id);
    setSelectedInstIds([]);
    setSubjects(getDefaultCombinationForCourse(course));
    setTargetScore(course.cutoff_competitive);
    setInstQuery("");
    setShowAllUnis(false);
    goToStep("universities", "forward");
  }

  function toggleInstitution(instId: string) {
    setSelectedInstIds((prev) => {
      const next = prev.includes(instId)
        ? prev.filter((id) => id !== instId)
        : prev.length >= 3
          ? [...prev.slice(1), instId]
          : [...prev, instId];

      const primary = NIGERIAN_INSTITUTIONS.find((i) => i.id === next[0]);
      if (selectedCourse && primary) {
        const rule = resolveInstitutionCourseRule(selectedCourse, primary, stateOfOrigin);
        setSubjects(getDefaultCombinationForCourse(rule.effectiveCourse));
        setTargetScore(rule.targetCutoff);
      } else if (selectedCourse) {
        setSubjects(getDefaultCombinationForCourse(selectedCourse));
        setTargetScore(selectedCourse.cutoff_competitive);
      }
      return next;
    });
  }

  function pickElectiveSlot(slotOptions: readonly SubjectCode[], chosen: SubjectCode) {
    if (!effectiveCourse) return;
    const base = [...effectiveCourse.compulsory_subjects];
    const otherChoices = subjects.filter(
      (s) => !base.includes(s) && !slotOptions.includes(s),
    );
    const next = Array.from(new Set([...base, ...otherChoices, chosen])).slice(0, 4);
    if (next.length < 4) {
      for (const slot of effectiveCourse.elective_slots) {
        if (next.length >= 4) break;
        const fill = slot.options.find((opt) => !next.includes(opt));
        if (fill) next.push(fill);
      }
    }
    setSubjects(next);
  }

  function toggleCustomSubject(code: Exclude<SubjectCode, "ENG">) {
    setSubjects((prev) => {
      const electives = prev.filter((c) => c !== "ENG");
      if (electives.includes(code)) {
        return ["ENG", ...electives.filter((c) => c !== code)];
      }
      if (electives.length >= 3) {
        return ["ENG", ...electives.slice(1), code];
      }
      return ["ENG", ...electives, code];
    });
  }

  function toggleStrongSubject(code: Exclude<SubjectCode, "ENG">) {
    setStrongSubjects((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 3) return [...prev.slice(1), code];
      return [...prev, code];
    });
  }

  function toggleCareerArea(id: CareerAreaId) {
    setCareerAreas((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  }

  async function handleFinish(destination: string) {
    if (subjects.length !== 4) return;
    setSaving(true);
    await saveSetup({
      studentName: name,
      targetCourseId: selectedCourseId || (eligibleFromSubjects[0]?.id ?? null),
      targetInstitutionIds: selectedInstIds,
      stateOfOrigin,
      subjects,
      targetScore,
      weeksToExam,
    });
    setSaving(false);
    navigate(destination);
  }

  const stepNumber =
    step === "intent"
      ? 1
      : step === "course" || step === "discover_input" || step === "subjects"
        ? 1
        : step === "universities" || step === "discover_results"
          ? 2
          : 3;

  function goBack() {
    if (step === "course" || step === "discover_input" || step === "subjects") {
      goToStep("intent", "back");
    } else if (step === "universities") {
      goToStep("course", "back");
    } else if (step === "discover_results") {
      goToStep("discover_input", "back");
    } else if (step === "plan") {
      goToStep(selectedCourseId ? "universities" : "subjects", "back");
    }
  }

  const firstSubject = subjects[0] ?? "ENG";
  const visibleUniversities =
    showAllUnis || instQuery.trim().length > 0
      ? universitySearch.offering
      : universitySearch.offering.slice(0, 6);
  const animClass =
    navDir === "back" ? "animate-kleva-back" : "animate-kleva-forward";

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F6F5F0] text-[#111827]">
      <header className="border-b border-[#DDD9CE]">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            {step !== "intent" && (
              <button
                type="button"
                onClick={goBack}
                aria-label="Go back"
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <KlevaLogo />
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#E7F2EE] px-2.5 py-1 text-xs font-semibold text-[#064E3B] tabular-nums">
              Step {stepNumber} of 3
            </span>
            {hasCompletedSetup && (
              <Link
                to="/today"
                className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
              >
                Dashboard
              </Link>
            )}
          </div>
        </div>
        <div className="h-1 w-full bg-[#ECEAE3]" aria-hidden="true">
          <div
            className="h-full bg-[#064E3B] transition-[width] duration-300 ease-out"
            style={{ width: `${(stepNumber / 3) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <div key={step} className={animClass}>
        {step === "intent" && (
          <section className="space-y-8">
            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
                Prepare smartly for the course and university you want.
              </h1>
              <p className="text-base leading-relaxed text-[#4B5563]">
                Tell Kleva where you stand so we can verify your JAMB subject rules,
                check catchment quotas, and focus on the topics costing you marks.
              </p>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#4B5563]">
                First name (optional)
              </span>
              <input
                type="text"
                name="studentName"
                autoComplete="given-name"
                placeholder="e.g. Chidi"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 w-full rounded-xl border border-[#DDD9CE] bg-white px-4 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
              />
            </label>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#4B5563]">
                Where are you starting from?
              </p>

              <button
                type="button"
                onClick={() => goToStep("course", "forward")}
                className="flex min-h-20 w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#DDD9CE] bg-white p-5 text-left transition-colors hover:border-[#064E3B]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-base font-bold text-[#111827]">
                    <GraduationCap
                      className="h-4 w-4 text-[#064E3B]"
                      aria-hidden="true"
                    />
                    <span>I already have a course in mind</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#4B5563]">
                    See which Nigerian universities offer it, check catchment and special
                    IBASS rules, and verify your subjects.
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#064E3B]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => goToStep("discover_input", "forward")}
                className="flex min-h-20 w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#DDD9CE] bg-white p-5 text-left transition-colors hover:border-[#064E3B]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-base font-bold text-[#111827]">
                    <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                    <span>Recommend courses and schools for me</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#4B5563]">
                    Share your strongest subjects, interests, and priorities, and Kleva will
                    suggest realistic course and university matches.
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-[#064E3B]" aria-hidden="true" />
              </button>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => goToStep("subjects", "forward")}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#064E3B] hover:underline"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Already registered my 4 JAMB subjects</span>
              </button>
            </div>
          </section>
        )}

        {step === "course" && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                What course do you want to study?
              </h1>
              <p className="text-sm text-[#4B5563]">
                Pick a target course to check offering universities and exact UTME rules.
              </p>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#4B5563]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={courseQuery}
                onChange={(e) => setCourseQuery(e.target.value)}
                placeholder="Search Medicine, Petroleum Engineering, Computer Science, Law..."
                aria-label="Search course"
                className="min-h-12 w-full rounded-xl border border-[#DDD9CE] bg-white pl-10 pr-4 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {FACULTY_CHIPS.map((fac) => (
                <button
                  key={fac}
                  type="button"
                  onClick={() => setFacultyFilter(fac)}
                  className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    facultyFilter === fac
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#4B5563] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {fac}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredCourses.map((course) => {
                const count = offeringCountByCourse.get(course.id) ?? 0;
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => chooseCourse(course)}
                    className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#DDD9CE] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#064E3B]"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-[#111827]">{course.name}</p>
                      <p className="text-xs text-[#4B5563]">
                        {course.faculty} · {count} indexed universities
                      </p>
                    </div>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-[#064E3B]"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}

              {filteredCourses.length === 0 && (
                <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 text-sm text-[#4B5563]">
                  No course matched &ldquo;{courseQuery}&rdquo;. Try another keyword or
                  use Kleva&apos;s{" "}
                  <button
                    type="button"
                    onClick={() => goToStep("discover_input", "forward")}
                    className="font-semibold text-[#064E3B] underline"
                  >
                    course recommender
                  </button>
                  .
                </div>
              )}
            </div>
          </section>
        )}

        {step === "universities" && selectedCourse && (
          <section className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-[#E7F2EE] px-2.5 py-1 text-[11px] font-semibold text-[#064E3B]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verified 2025/2026 JAMB IBASS &amp; Quota Matrix</span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                Which universities are you considering for {selectedCourse.name}?
              </h1>
              <p className="text-sm text-[#4B5563]">
                Pick up to 3 schools to check availability, JAMB catchment quotas, and
                special subject rules.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#4B5563]">
                  State of Origin (for Catchment and ELDS quota)
                </span>
                <select
                  value={stateOfOrigin ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    const nextState = val ? (val as NigerianState) : null;
                    setStateOfOrigin(nextState);
                    const primary = selectedInstitutions[0];
                    if (primary && selectedCourse) {
                      const updated = resolveInstitutionCourseRule(
                        selectedCourse,
                        primary,
                        nextState,
                      );
                      setTargetScore(updated.targetCutoff);
                    }
                  }}
                  className="min-h-11 w-full rounded-xl border border-[#DDD9CE] bg-white px-3 text-sm text-[#111827]"
                >
                  <option value="">Not specified (show Merit cut-offs)</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#4B5563]">
                  Search university by name or state
                </span>
                <input
                  type="search"
                  value={instQuery}
                  onChange={(e) => setInstQuery(e.target.value)}
                  placeholder="e.g. UNILAG, LASU, FUTO, ABU..."
                  className="min-h-11 w-full rounded-xl border border-[#DDD9CE] bg-white px-3 text-sm text-[#111827]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(["All", "Federal", "State", "Private"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInstTypeFilter(t)}
                  className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                    instTypeFilter === t
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#4B5563]"
                  }`}
                >
                  {t}
                </button>
              ))}

              <select
                aria-label="Filter by geopolitical zone"
                value={instZoneFilter}
                onChange={(e) =>
                  setInstZoneFilter(e.target.value as NigerianZone | "All")
                }
                className="min-h-11 rounded-lg border border-[#DDD9CE] bg-white px-3 text-xs font-semibold text-[#111827]"
              >
                <option value="All">All Zones</option>
                {NIGERIAN_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>

            {universitySearch.missingSearched.length > 0 && (
              <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-[#92400E]">
                {universitySearch.missingSearched.map((miss) => (
                  <div key={miss.institution.id} className="space-y-1">
                    <p className="font-bold">
                      {miss.institution.short_name} ({miss.institution.name}) does not
                      offer {selectedCourse.name}.
                    </p>
                    <p>
                      Available related courses at {miss.institution.short_name}:{" "}
                      {miss.alternativeCourses.map((c) => c.name).join(", ")}.
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              {visibleUniversities.map((rule) => {
                const picked = selectedInstIds.includes(rule.institution.id);
                return (
                  <button
                    key={rule.institution.id}
                    type="button"
                    onClick={() => toggleInstitution(rule.institution.id)}
                    className={`block w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                      picked
                        ? "border-[#064E3B] bg-[#EDF5F2]"
                        : "border-[#DDD9CE] bg-white hover:border-[#064E3B]/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-[#111827]">
                          {rule.institution.name} ({rule.institution.short_name})
                        </p>
                        <p className="text-xs text-[#4B5563]">
                          {rule.institution.type} · {rule.institution.state} ·{" "}
                          {rule.institution.screening_type}
                        </p>
                      </div>
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                          picked
                            ? "border-[#064E3B] bg-[#064E3B] text-white"
                            : "border-[#DDD9CE] bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-[#E7F2EE] px-2 py-1 font-semibold text-[#064E3B]">
                        {rule.quotaLabel}
                      </span>
                      <span className="rounded-md bg-white px-2 py-1 font-semibold text-[#111827] tabular-nums">
                        Target: {rule.targetCutoff}+
                      </span>
                      {rule.quotaBracket !== "merit" && rule.quotaBracket !== "open_merit" && (
                        <span className="text-[#4B5563] tabular-nums">
                          (Merit: {rule.meritCutoff}+)
                        </span>
                      )}
                    </div>

                    {rule.specialConsideration && (
                      <p className="mt-2 flex items-start gap-1.5 text-xs text-[#B45309]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{rule.specialConsideration}</span>
                      </p>
                    )}

                    {rule.olevelNote && (
                      <p className="mt-1 flex items-start gap-1.5 text-xs text-[#4B5563]">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B]" aria-hidden="true" />
                        <span>O&apos;Level note: {rule.olevelNote}</span>
                      </p>
                    )}
                  </button>
                );
              })}

              {!showAllUnis &&
                instQuery.trim().length === 0 &&
                universitySearch.offering.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllUnis(true)}
                    className="min-h-11 w-full cursor-pointer rounded-xl border border-[#DDD9CE] bg-white text-xs font-semibold text-[#064E3B] hover:bg-[#ECEAE3]"
                  >
                    Show all {universitySearch.offering.length} offering universities
                  </button>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DDD9CE] pt-5">
              <button
                type="button"
                onClick={() => {
                  setSubjects(getDefaultCombinationForCourse(selectedCourse));
                  setTargetScore(
                    primaryRule?.targetCutoff ?? selectedCourse.cutoff_competitive,
                  );
                  goToStep("plan", "forward");
                }}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white hover:bg-[#043B2D]"
              >
                <span>
                  {selectedInstitutions.length > 0
                    ? `Continue with ${selectedInstitutions[0]!.short_name}`
                    : "Continue (Any University)"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {step === "discover_input" && (
          <section className="space-y-7">
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                Let&apos;s find courses and universities that fit you.
              </h1>
              <p className="text-sm text-[#4B5563]">
                Pick your areas of interest and up to 3 school subjects you handle best.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#111827]">
                1. Which career areas interest you? (Pick 1 or 2)
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {CAREER_AREAS.map((area) => {
                  const active = careerAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleCareerArea(area.id)}
                      className={`min-h-14 cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                        active
                          ? "border-[#064E3B] bg-[#EDF5F2]"
                          : "border-[#DDD9CE] bg-white hover:border-[#064E3B]/50"
                      }`}
                    >
                      <p className="text-sm font-bold text-[#111827]">{area.label}</p>
                      <p className="text-xs text-[#4B5563]">{area.keywordHint}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#111827]">
                2. Your 3 strongest subjects (besides Use of English)
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {SUBJECT_CATALOG.filter((s) => s.code !== "ENG").map((subj) => {
                  const code = subj.code as Exclude<SubjectCode, "ENG">;
                  const picked = strongSubjects.includes(code);
                  return (
                    <button
                      key={subj.code}
                      type="button"
                      onClick={() => toggleStrongSubject(code)}
                      className={`min-h-11 cursor-pointer rounded-lg border px-3 text-left text-xs font-semibold transition-colors ${
                        picked
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                      }`}
                    >
                      {subj.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 rounded-xl border border-[#DDD9CE] bg-white p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111827]">
                  Comfort with Mathematics (for WAEC &amp; UTME)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOlevelMathsOk(true)}
                    className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                      olevelMathsOk
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                    }`}
                  >
                    Strong / Preparing Credit
                  </button>
                  <button
                    type="button"
                    onClick={() => setOlevelMathsOk(false)}
                    className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                      !olevelMathsOk
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                    }`}
                  >
                    Prefer Non-Maths
                  </button>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-[#111827]">
                  State of Origin (for Catchment &amp; ELDS)
                </span>
                <select
                  value={stateOfOrigin ?? ""}
                  onChange={(e) =>
                    setStateOfOrigin(
                      e.target.value ? (e.target.value as NigerianState) : null,
                    )
                  }
                  className="min-h-11 w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-3 text-xs font-semibold text-[#111827]"
                >
                  <option value="">Any / Prefer not to say</option>
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-4">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#111827]">Tuition Budget Comfort</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "any", label: "Any Budget" },
                      { id: "federal_low", label: "Federal (Lowest fees)" },
                      { id: "state_moderate", label: "Federal or State" },
                      { id: "private", label: "Private Open Merit" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBudgetTier(opt.id);
                        if (opt.id === "federal_low") setPreferredTier("Federal");
                        else if (opt.id === "private") setPreferredTier("Private");
                        else setPreferredTier("Any");
                      }}
                      className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                        budgetTier === opt.id
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 border-t border-[#ECEAE3] pt-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#111827]">
                    Academic Calendar Priority
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setCalendarPriority("any")}
                      className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                        calendarPriority === "any"
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      Balanced
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarPriority("steady")}
                      className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                        calendarPriority === "steady"
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      Steady Calendar
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#111827]">Location Preference</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRelocateOk(true)}
                      className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                        relocateOk
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      Anywhere in Nigeria
                    </button>
                    <button
                      type="button"
                      onClick={() => setRelocateOk(false)}
                      className={`min-h-11 cursor-pointer rounded-lg border px-2 text-xs font-semibold ${
                        !relocateOk
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      My Zone / Catchment
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => goToStep("discover_results", "forward")}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white hover:bg-[#043B2D]"
            >
              <span>Show Recommended Paths</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        )}

        {step === "discover_results" && (
          <section className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-[#E7F2EE] px-2.5 py-1 text-[11px] font-semibold text-[#064E3B]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {aiAdvice?.source === "ai_grounded"
                    ? "AI Advisor + Verified 2025/2026 IBASS Rules"
                    : "Verified 2025/2026 JAMB IBASS & Quota Matrix"}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                Recommended courses and universities for you
              </h1>
              <p className="text-sm text-[#4B5563]">
                {aiAdvice?.summary ??
                  `Ranked by your subject strengths, budget, and ${
                    stateOfOrigin ? `${stateOfOrigin} quota eligibility` : "merit competition"
                  }.`}
              </p>
            </div>

            <div className="space-y-4">
              {recommendations.map((rec) => {
                const aiCourseNote = aiAdvice?.courseNotes[rec.course.name];
                return (
                <div
                  key={rec.course.id}
                  className="space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                          rec.tier === "Best Match"
                            ? "bg-[#E7F2EE] text-[#064E3B]"
                            : rec.tier === "Ambitious Target"
                              ? "bg-amber-50 text-[#B45309]"
                              : "bg-[#ECEAE3] text-[#111827]"
                        }`}
                      >
                        {rec.tier}
                      </span>
                      <h2 className="mt-1 text-base font-bold text-[#111827]">
                        {rec.course.name}
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-[#4B5563]">
                      {rec.course.faculty}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#4B5563]">
                    {aiCourseNote ? `${rec.reason} ${aiCourseNote}` : rec.reason}
                  </p>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {rec.suggestedSubjects.map((code) => (
                      <span
                        key={code}
                        className="rounded-md border border-[#DDD9CE] bg-[#FAF9F5] px-2 py-1 font-medium text-[#111827]"
                      >
                        {SUBJECT_NAME_MAP[code]}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1 border-t border-[#ECEAE3] pt-2.5 text-xs text-[#4B5563]">
                    <p className="font-semibold text-[#111827]">Top matching schools:</p>
                    {rec.topInstitutions.map((instRule) => (
                      <p key={instRule.institution.id} className="tabular-nums">
                        {instRule.institution.short_name}: {instRule.targetCutoff}+ target (
                        {instRule.quotaLabel})
                      </p>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCourseId(rec.course.id);
                      const topIds = rec.topInstitutions
                        .slice(0, 2)
                        .map((r) => r.institution.id);
                      setSelectedInstIds(topIds);
                      setSubjects(rec.suggestedSubjects);
                      setTargetScore(
                        rec.topInstitutions[0]?.targetCutoff ??
                          rec.course.cutoff_competitive,
                      );
                      goToStep("plan", "forward");
                    }}
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
                  >
                    <span>Select This Path</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                );
              })}
            </div>
          </section>
        )}

        {step === "subjects" && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                Select your 4 registered UTME subjects
              </h1>
              <p className="text-sm text-[#4B5563]">
                Use of English is compulsory nationwide. Pick 3 electives across all 24
                remaining subjects to see which courses you qualify for.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex min-h-11 items-center justify-between rounded-lg border border-[#064E3B] bg-[#EDF5F2] px-3 text-xs font-semibold text-[#064E3B]">
                <span>Use of English</span>
                <span>Required</span>
              </div>

              {SUBJECT_CATALOG.filter((s) => s.code !== "ENG").map((subj) => {
                const code = subj.code as Exclude<SubjectCode, "ENG">;
                const checked = subjects.includes(code);
                return (
                  <button
                    key={subj.code}
                    type="button"
                    onClick={() => toggleCustomSubject(code)}
                    className={`flex min-h-11 cursor-pointer items-center justify-between rounded-lg border px-3 text-left text-xs font-semibold transition-colors ${
                      checked
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                    }`}
                  >
                    <span>{subj.name}</span>
                    {checked && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2 rounded-xl border border-[#DDD9CE] bg-white p-4">
              <p className="text-xs font-bold text-[#111827] tabular-nums">
                Courses eligible for your {subjects.length} selected subjects (
                {eligibleFromSubjects.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {eligibleFromSubjects.slice(0, 8).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCourseId(c.id);
                      setTargetScore(c.cutoff_competitive);
                      goToStep("universities", "forward");
                    }}
                    className="min-h-11 cursor-pointer rounded-md border border-[#DDD9CE] bg-[#FAF9F5] px-2.5 text-xs font-medium text-[#111827] hover:border-[#064E3B]"
                  >
                    {c.name}
                  </button>
                ))}
                {eligibleFromSubjects.length === 0 && (
                  <p className="text-xs text-[#B45309]">
                    Select 3 electives to see matching courses.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={subjects.length !== 4}
              onClick={() => {
                const topEligible = eligibleFromSubjects[0];
                if (topEligible) {
                  setSelectedCourseId(topEligible.id);
                  setTargetScore(topEligible.cutoff_competitive);
                }
                goToStep("plan", "forward");
              }}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white hover:bg-[#043B2D] disabled:opacity-40"
            >
              <span>Continue with Selected Subjects</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        )}

        {step === "plan" && (
          <section className="space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
                Confirm your 4 UTME subjects and target.
              </h1>
              <p className="text-sm text-[#4B5563]">
                {selectedCourse ? selectedCourse.name : "Custom UTME Track"}
                {primaryRule
                  ? ` at ${primaryRule.institution.short_name} (${primaryRule.quotaLabel})`
                  : ""}
                .{" "}
                <button
                  type="button"
                  onClick={() => goToStep("course", "back")}
                  className="cursor-pointer font-semibold text-[#064E3B] underline"
                >
                  Change course or school
                </button>
              </p>
            </div>

            <div className="space-y-2.5">
              {subjects.map((code) => {
                const isCompulsory =
                  effectiveCourse?.compulsory_subjects.includes(code) ?? code === "ENG";
                return (
                  <div
                    key={code}
                    className="flex min-h-13 items-center justify-between rounded-xl border border-[#064E3B] bg-[#EDF5F2] px-4 text-sm font-semibold text-[#111827]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#064E3B] text-white">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span>{SUBJECT_NAME_MAP[code]}</span>
                    </div>
                    {isCompulsory && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B]">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Required
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {primaryRule && (primaryRule.specialConsideration || primaryRule.olevelNote) && (
              <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-[#111827]">
                {primaryRule.specialConsideration && (
                  <p className="font-semibold text-[#B45309]">
                    {primaryRule.institution.short_name} rule:{" "}
                    {primaryRule.specialConsideration}
                  </p>
                )}
                {primaryRule.olevelNote && (
                  <p className="text-[#4B5563]">
                    O&apos;Level requirement: {primaryRule.olevelNote}
                  </p>
                )}
              </div>
            )}

            {effectiveCourse && effectiveCourse.elective_slots.length > 0 && (
              <div className="space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-4">
                {effectiveCourse.elective_slots.map((slot) => (
                  <div key={slot.label} className="space-y-2">
                    <p className="text-xs font-semibold text-[#4B5563]">{slot.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {slot.options.map((opt) => {
                        const active = subjects.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => pickElectiveSlot(slot.options, opt)}
                            className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                              active
                                ? "border-[#064E3B] bg-[#064E3B] text-white"
                                : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                            }`}
                          >
                            {SUBJECT_NAME_MAP[opt]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {comboCheck && !comboCheck.valid && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-[#B91C1C]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Missing required subjects:{" "}
                  {comboCheck.missingCompulsory
                    .map((c) => SUBJECT_NAME_MAP[c])
                    .join(", ")}
                </span>
              </div>
            )}

            <div className="space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#4B5563]">
                    Target UTME Score
                  </p>
                  <p className="font-display text-2xl font-extrabold text-[#111827] tabular-nums">
                    {targetScore} <span className="text-sm font-medium text-[#4B5563]">/ 400</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease target score by 5"
                    onClick={() => setTargetScore((v) => Math.max(160, v - 5))}
                    className="min-h-11 min-w-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] text-sm font-bold text-[#111827] hover:bg-[#ECEAE3]"
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    aria-label="Increase target score by 5"
                    onClick={() => setTargetScore((v) => Math.min(380, v + 5))}
                    className="min-h-11 min-w-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] text-sm font-bold text-[#111827] hover:bg-[#ECEAE3]"
                  >
                    +5
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-[#ECEAE3] pt-3">
                <p className="text-xs font-semibold text-[#4B5563]">
                  Approximate time until your UTME sitting
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {EXAM_HORIZONS.map((h) => (
                    <button
                      key={h.weeks}
                      type="button"
                      onClick={() => setWeeksToExam(h.weeks)}
                      className={`min-h-11 cursor-pointer rounded-lg border text-xs font-semibold ${
                        weeksToExam === h.weeks
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#4B5563]">
                Kleva will prescribe your needed daily study range right after your
                diagnostic checkup once we measure which topics are costing you marks.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={saving || subjects.length !== 4}
                onClick={() =>
                  void handleFinish(`/diagnostic?subject=${firstSubject}`)
                }
                className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white hover:bg-[#043B2D] disabled:opacity-40"
              >
                <span>
                  {saving
                    ? "Saving plan..."
                    : `Start ${SUBJECT_NAME_MAP[firstSubject]} Checkup`}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                disabled={saving || subjects.length !== 4}
                onClick={() => void handleFinish("/today")}
                className="min-h-11 w-full cursor-pointer text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
              >
                Skip checkup for now and open Today&apos;s Mission
              </button>
            </div>
          </section>
        )}
        </div>
      </main>
    </div>
  );
}
