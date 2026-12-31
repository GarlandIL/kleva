import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  GraduationCap,
  Lock,
  Search,
} from "lucide-react";
import type { CourseRequirement, SubjectCode } from "@kleva/content-schema";
import {
  findEligibleCourses,
  getDefaultCombinationForCourse,
  validateSubjectCombination,
} from "@kleva/engine";
import { KlevaLogo } from "../components/KlevaLogo";
import {
  IBASS_COURSES,
  SUBJECT_CATALOG,
  SUBJECT_NAME_MAP,
} from "../data/catalog";
import { useKlevaStore } from "../store/useKlevaStore";

const TIME_PRESETS = [15, 30, 45, 60];

export function OnboardingScreen() {
  const navigate = useNavigate();
  const {
    studentName: storedName,
    targetCourseId: storedCourseId,
    selectedSubjects: storedSubjects,
    targetScore: storedTarget,
    dailyMinutes: storedMinutes,
    saveSetup,
  } = useKlevaStore();

  const [mode, setMode] = useState<"course" | "custom">("course");
  const [name, setName] = useState(storedName);
  const [courseQuery, setCourseQuery] = useState("");
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    storedCourseId ?? "CSC",
  );
  const [subjects, setSubjects] = useState<SubjectCode[]>(
    storedSubjects.length === 4 ? storedSubjects : ["ENG", "MTH", "PHY", "CHM"],
  );
  const [targetScore, setTargetScore] = useState(storedTarget);
  const [dailyMinutes, setDailyMinutes] = useState(storedMinutes);
  const [saving, setSaving] = useState(false);

  const selectedCourse: CourseRequirement | undefined = useMemo(
    () => IBASS_COURSES.find((c) => c.id === selectedCourseId),
    [selectedCourseId],
  );

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    if (!q) return IBASS_COURSES;
    return IBASS_COURSES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.faculty.toLowerCase().includes(q),
    );
  }, [courseQuery]);

  const comboCheck = useMemo(() => {
    if (!selectedCourse) return null;
    return validateSubjectCombination(selectedCourse, subjects);
  }, [selectedCourse, subjects]);

  const eligibleCourses = useMemo(
    () => findEligibleCourses(IBASS_COURSES, subjects),
    [subjects],
  );

  function chooseCourse(course: CourseRequirement) {
    setSelectedCourseId(course.id);
    const defaults = getDefaultCombinationForCourse(course);
    setSubjects(defaults);
    setTargetScore(course.cutoff_competitive);
  }

  function pickElectiveSlot(slotOptions: readonly SubjectCode[], chosen: SubjectCode) {
    if (!selectedCourse) return;
    const base = [...selectedCourse.compulsory_subjects];
    // Keep other non-compulsory picks that are valid in other slots, replace matching slot
    const otherChoices = subjects.filter(
      (s) => !base.includes(s) && !slotOptions.includes(s),
    );
    const next = Array.from(new Set([...base, ...otherChoices, chosen])).slice(0, 4);
    if (next.length < 4) {
      for (const slot of selectedCourse.elective_slots) {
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

  async function handleStart(destination: string) {
    if (subjects.length !== 4) return;
    setSaving(true);
    await saveSetup({
      studentName: name,
      targetCourseId: mode === "course" ? selectedCourseId : (eligibleCourses[0]?.id ?? null),
      subjects,
      targetScore,
      dailyMinutes,
    });
    setSaving(false);
    navigate(destination);
  }

  const firstCheckSubject = subjects[0] ?? "ENG";

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#111827]">
      <header className="border-b border-[#DDD9CE]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <KlevaLogo />
          <span className="rounded-md bg-[#E7F2EE] px-2.5 py-1 text-xs font-semibold text-[#064E3B]">
            UTME Advisor &amp; Prep
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-7 px-4 py-7 sm:px-6 sm:py-10">
        <div className="border-b border-[#DDD9CE] pb-7">
          <div className="max-w-xl space-y-2.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
              Plan your UTME around the course you want.
            </h1>
            <p className="text-base leading-relaxed text-[#4B5563]">
              Verify your exact JAMB IBASS subject combination and realistic cut-off score,
              then uncover the weak topics costing you marks.
            </p>
          </div>
        </div>

        <section className="space-y-4 border-b border-[#DDD9CE] pb-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#4B5563]">
                First name (optional)
              </span>
              <input
                type="text"
                name="studentName"
                autoComplete="given-name"
                placeholder="e.g. Chidi…"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-11 w-full rounded-lg border border-[#DDD9CE] bg-white px-3.5 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#4B5563]">
                How would you like to start?
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("course")}
                  className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    mode === "course"
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  Pick Target Course
                </button>
                <button
                  type="button"
                  onClick={() => setMode("custom")}
                  className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    mode === "custom"
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  All 25 Subjects
                </button>
              </div>
            </div>
          </div>
        </section>

        {mode === "course" ? (
          <section className="space-y-5 border-b border-[#DDD9CE] pb-7">
            <div className="space-y-2">
              <label
                htmlFor="course-search"
                className="flex items-center gap-2 text-base font-bold text-[#111827]"
              >
                <GraduationCap className="h-4 w-4 text-[#064E3B]" aria-hidden="true" />
                <span>1. What do you want to study?</span>
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#4B5563]"
                  aria-hidden="true"
                />
                <input
                  id="course-search"
                  type="search"
                  value={courseQuery}
                  onChange={(e) => setCourseQuery(e.target.value)}
                  placeholder="Search Medicine, Law, Computer Science, Accounting…"
                  className="min-h-11 w-full rounded-lg border border-[#DDD9CE] bg-white pl-9 pr-3.5 text-sm text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
                />
              </div>

              <div className="grid max-h-56 grid-cols-1 gap-2 overflow-y-auto pt-1 sm:grid-cols-2">
                {filteredCourses.map((course) => {
                  const active = course.id === selectedCourseId;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => chooseCourse(course)}
                      className={`flex min-h-13 cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "border-[#064E3B] bg-[#EDF5F2] text-[#111827]"
                          : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/50"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-sm font-semibold">{course.name}</p>
                        <p className="text-[11px] text-[#4B5563]">{course.faculty}</p>
                      </div>
                      <span className="shrink-0 text-xs font-bold tabular-nums text-[#064E3B]">
                        {course.cutoff_competitive}+
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedCourse && (
              <div className="space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#ECEAE3] pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#111827]">
                      {selectedCourse.name} Combination
                    </h2>
                    <p className="text-xs text-[#4B5563]">{selectedCourse.notes}</p>
                  </div>
                  {comboCheck?.valid ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-[#047857]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      IBASS Valid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#B91C1C]">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Incomplete
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedCourse.compulsory_subjects.map((code) => (
                    <div
                      key={code}
                      className="flex min-h-11 items-center justify-between rounded-lg border border-[#064E3B]/30 bg-[#EDF5F2] px-3.5 py-2 text-sm font-semibold text-[#064E3B]"
                    >
                      <span>{SUBJECT_NAME_MAP[code]}</span>
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  ))}
                </div>

                {selectedCourse.elective_slots.map((slot, idx) => (
                  <div key={idx} className="space-y-2">
                    <p className="text-xs font-semibold text-[#4B5563]">{slot.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {slot.options.map((opt) => {
                        const active = subjects.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => pickElectiveSlot(slot.options, opt)}
                            className={`min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                              active
                                ? "border-[#064E3B] bg-[#064E3B] text-white"
                                : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827] hover:bg-[#ECEAE3]"
                            }`}
                          >
                            {SUBJECT_NAME_MAP[opt]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="grid gap-3 border-t border-[#ECEAE3] pt-3 text-xs text-[#4B5563] sm:grid-cols-2">
                  <div>
                    <p className="font-semibold text-[#111827]">O&apos;Level Requirements (5 Credits)</p>
                    <p className="mt-0.5">{selectedCourse.olevel_requirements.join(", ")}</p>
                  </div>
                  <div className="tabular-nums">
                    <p className="font-semibold text-[#111827]">Realistic Cut-Off Benchmarks</p>
                    <p className="mt-0.5">
                      Min {selectedCourse.cutoff_min} / Competitive {selectedCourse.cutoff_competitive} / Premier {selectedCourse.cutoff_premier}+
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-4 border-b border-[#DDD9CE] pb-7">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-bold text-[#111827]">
                Pick your 4 UTME subjects (All 25 Official Subjects)
              </h2>
              <span className="text-xs font-semibold tabular-nums text-[#4B5563]">
                {subjects.length} of 4 chosen
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {SUBJECT_CATALOG.map((info) => {
                const locked = info.code === "ENG";
                const active = subjects.includes(info.code);
                return (
                  <button
                    key={info.code}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      if (info.code !== "ENG") toggleCustomSubject(info.code);
                    }}
                    className={`flex min-h-12 cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors disabled:cursor-default ${
                      active
                        ? "border-[#064E3B] bg-[#EDF5F2] text-[#064E3B]"
                        : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/40"
                    }`}
                  >
                    <span className="truncate pr-2">{info.name}</span>
                    {locked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          active
                            ? "border-[#064E3B] bg-[#064E3B] text-white"
                            : "border-[#DDD9CE] bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#DDD9CE] bg-white p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#111827]">
                <Compass className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <span>Courses eligible with your combination ({eligibleCourses.length})</span>
              </p>
              <p className="mt-1 text-xs text-[#4B5563]">
                {eligibleCourses.length > 0
                  ? eligibleCourses.map((c) => c.name).join(", ")
                  : "Pick 3 electives to see matching IBASS degree courses."}
              </p>
            </div>
          </section>
        )}

        <section className="grid gap-6 border-b border-[#DDD9CE] pb-7 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-bold text-[#111827]">
              Target UTME score (out of 400)
            </span>
            <input
              type="number"
              inputMode="numeric"
              min={150}
              max={400}
              value={targetScore}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) setTargetScore(Math.min(400, Math.max(0, v)));
              }}
              className="min-h-11 w-full rounded-lg border border-[#DDD9CE] bg-white px-3.5 text-base font-bold tabular-nums text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
            />
          </label>

          <div className="space-y-2">
            <p className="text-sm font-bold text-[#111827]">Daily study time</p>
            <div className="grid grid-cols-4 gap-2">
              {TIME_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyMinutes(mins)}
                  className={`min-h-11 cursor-pointer rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                    dailyMinutes === mins
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={subjects.length !== 4 || saving}
            onClick={() => handleStart("/diagnostic")}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <span>
              {saving
                ? "Saving plan…"
                : `Start ${SUBJECT_NAME_MAP[firstCheckSubject]} Diagnostic`}
            </span>
            <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </button>

          <Link
            to="/today"
            onClick={(e) => {
              if (subjects.length === 4) {
                e.preventDefault();
                void handleStart("/today");
              }
            }}
            className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-[#4B5563] underline-offset-4 hover:text-[#111827] hover:underline"
          >
            Skip checkup and open Today&apos;s Mission
          </Link>
        </div>
      </main>
    </div>
  );
}
