import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ClipboardList,
  Clock,
  Flame,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import type { MissionBlockType } from "@kleva/engine";
import { AppShell } from "../components/AppShell";
import { SUBJECT_NAME_MAP } from "../data/catalog";
import { useKlevaStore } from "../store/useKlevaStore";

export function TodayScreen() {
  const {
    studentName,
    targetScore,
    diagnosedSubjects,
    selectedSubjects,
    getTargetCourse,
    getPrimaryRule,
    getStudyPlan,
    getTodayMission,
    getPrediction,
    getStreakDays,
  } = useKlevaStore();

  const mission = getTodayMission();
  const prediction = getPrediction();
  const course = getTargetCourse();
  const primaryRule = getPrimaryRule();
  const studyPlan = getStudyPlan();
  const streakDays = getStreakDays();

  const focusTopicNames = mission.focusSubtopics
    .map((id) => {
      const code = id.split(".")[0];
      const pack = code
        ? useKlevaStore.getState().packs[code as keyof typeof SUBJECT_NAME_MAP]
        : undefined;
      return pack?.subtopics.find((s) => s.id === id)?.name ?? id;
    })
    .slice(0, 2);

  const rawStages: {
    key: MissionBlockType;
    title: string;
    detail: string;
    mins: number;
    count: number;
    priorityTag?: string;
    status: "done" | "active" | "upcoming";
  }[] = [
    {
      key: "warmup",
      title: "Warm-up",
      detail: "Quick momentum items from stronger areas",
      mins: studyPlan.stageSplit.warmUp,
      count: mission.blocks.warmup.length,
      status: mission.blocks.warmup.length > 0 ? "active" : "done",
    },
    {
      key: "focus",
      title:
        focusTopicNames.length > 0
          ? `Main Focus: ${focusTopicNames[0]}`
          : "Main Focus",
      detail: "Weak-topic coaching with UTME speed tricks",
      mins: studyPlan.stageSplit.mainFocus,
      count: mission.blocks.focus.length,
      priorityTag: "Prioritized Weakness",
      status: mission.blocks.warmup.length === 0 ? "active" : "upcoming",
    },
    {
      key: "review",
      title: "Memory Review",
      detail: "Spaced repetition before recall fades",
      mins: studyPlan.stageSplit.memoryReview,
      count: mission.blocks.review.length,
      status: "upcoming",
    },
    {
      key: "stretch",
      title: "Stretch",
      detail: "Timed 40s/question speed challenge",
      mins: studyPlan.stageSplit.stretch,
      count: mission.blocks.stretch.length,
      status: "upcoming",
    },
  ];

  const activeStages = rawStages.filter((s) => s.count > 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <section className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DDD9CE] pb-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
              Today&apos;s Mission
            </h1>
            <p className="text-sm text-[#4B5563] tabular-nums">
              {studentName ? `Hello, ${studentName}` : "UTME Study Plan"} · Target:{" "}
              {targetScore}
              {course ? ` for ${course.name}` : ""}
              {primaryRule ? ` at ${primaryRule.institution.short_name}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-[#B45309] tabular-nums">
                <Flame className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                <span>
                  {streakDays === 0 ? "Start day 1 today" : `${streakDays}-day study streak`}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#064E3B]/20 bg-[#E7F2EE] px-3 py-1 text-xs font-semibold text-[#064E3B] tabular-nums">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  Needed daily: {studyPlan.minMinutesPerDay}-{studyPlan.maxMinutesPerDay} mins
                </span>
              </span>
            </div>
          </div>

          <Link
            to="/progress"
            className="rounded-xl border border-[#DDD9CE] bg-white px-4 py-2.5 text-right transition-colors hover:border-[#064E3B]"
          >
            <p className="text-[11px] font-medium text-[#4B5563]">Predicted UTME</p>
            <p className="font-display text-lg font-extrabold text-[#111827] tabular-nums">
              {prediction.total_low} - {prediction.total_high}
            </p>
          </Link>
        </section>

        {diagnosedSubjects.length === 0 && (
          <section className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Sparkles
                className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#111827]">
                  Run your first subject checkup
                </p>
                <p className="text-xs text-[#4B5563]">
                  Kleva pinpoints your weak topics and tailors your daily study minutes once
                  you complete a quick checkup on{" "}
                  {selectedSubjects.map((s) => SUBJECT_NAME_MAP[s]).join(", ")}.
                </p>
              </div>
            </div>
            <Link
              to="/diagnostic"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
            >
              Start checkup
            </Link>
          </section>
        )}

        <section className="space-y-4">
          {activeStages.length === 0 ? (
            <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 text-sm text-[#4B5563]">
              All mission items are completed for now. Drill any topic from your{" "}
              <Link to="/progress" className="font-semibold text-[#064E3B] underline">
                Weakness Report
              </Link>{" "}
              or take a timed CBT Mock.
            </div>
          ) : (
            <div className="relative space-y-3 pl-7">
              <div
                className="absolute bottom-6 left-2.5 top-6 w-0.5 bg-[#DDD9CE]"
                aria-hidden="true"
              />
              {activeStages.map((stage) => (
                <div key={stage.key} className="relative">
                  <span
                    className={`absolute -left-7 top-5 flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      stage.status === "done"
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : stage.status === "active"
                          ? "border-[#064E3B] bg-white"
                          : "border-[#DDD9CE] bg-[#ECEAE3]"
                    }`}
                    aria-hidden="true"
                  >
                    {stage.status === "done" && <Check className="h-3 w-3" />}
                    {stage.status === "active" && (
                      <span className="h-2 w-2 rounded-full bg-[#064E3B]" />
                    )}
                  </span>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#DDD9CE] bg-white p-4">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-bold text-[#111827]">{stage.title}</p>
                      <p className="text-xs text-[#4B5563] tabular-nums">
                        {stage.mins} mins ({stage.detail})
                      </p>
                      {stage.priorityTag && (
                        <span className="inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                          {stage.priorityTag}
                        </span>
                      )}
                    </div>

                    <span className="shrink-0 whitespace-nowrap rounded-md bg-[#ECEAE3] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#111827]">
                      {stage.count} {stage.count === 1 ? "item" : "items"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {mission.allItems.length > 0 && (
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                to="/practice?mode=mission"
                className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
              >
                <span>Start Today&apos;s Mission ({mission.allItems.length} items)</span>
                <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
              </Link>
              {mission.focusSubtopics[0] && (
                <Link
                  to={`/learn/${encodeURIComponent(mission.focusSubtopics[0])}`}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#DDD9CE] bg-white px-5 text-sm font-semibold text-[#064E3B] transition-colors hover:border-[#064E3B]"
                >
                  Open lesson: {focusTopicNames[0] ?? "Main focus"}
                </Link>
              )}
            </div>
          )}
        </section>

        <section className="grid gap-3 pt-1 sm:grid-cols-2">
          <Link
            to="/mock"
            className="flex min-h-16 items-center justify-between rounded-xl border border-[#DDD9CE] bg-white p-4 transition-colors hover:border-[#064E3B]"
          >
            <div className="flex items-center gap-3">
              <ClipboardList className="h-5 w-5 text-[#064E3B]" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#111827]">Shuffled CBT Mock</p>
                <p className="text-xs text-[#4B5563]">
                  {mission.suggestMock
                    ? "Recommended this week (8-key CBT)"
                    : "Sprint & Full 4-subject simulations"}
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
          </Link>

          <Link
            to="/setup"
            className="flex min-h-16 items-center justify-between rounded-xl border border-[#DDD9CE] bg-white p-4 transition-colors hover:border-[#064E3B]"
          >
            <div className="flex items-center gap-3">
              <GraduationCap className="h-5 w-5 text-[#064E3B]" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#111827]">Course &amp; University</p>
                <p className="text-xs text-[#4B5563]">
                  {selectedSubjects.join(", ")} ({studyPlan.minMinutesPerDay}-{studyPlan.maxMinutesPerDay}m/day)
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-[#4B5563]" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </AppShell>
  );
}
