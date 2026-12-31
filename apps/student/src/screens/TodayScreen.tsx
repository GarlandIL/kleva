import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ClipboardList, Flame, Sparkles } from "lucide-react";
import type { MissionBlockType } from "@kleva/engine";
import { AppShell } from "../components/AppShell";
import { useKlevaStore } from "../store/useKlevaStore";

const BLOCK_LABELS: Record<
  MissionBlockType,
  { title: string; subtitle: string }
> = {
  warmup: {
    title: "Warm-up",
    subtitle: "Quick confidence items from strong topics",
  },
  focus: {
    title: "Main Focus",
    subtitle: "Highest-impact weak topics for your target score",
  },
  review: {
    title: "Memory Review",
    subtitle: "Spaced repetition before retention fades",
  },
  stretch: {
    title: "Stretch",
    subtitle: "Harder exam-level questions",
  },
};

export function TodayScreen() {
  const {
    diagnosedSubjects,
    selectedSubjects,
    dailyMinutes,
    getTodayMission,
    getPrediction,
  } = useKlevaStore();

  const mission = getTodayMission();
  const prediction = getPrediction();

  const rawBlocks: { key: MissionBlockType; count: number }[] = [
    { key: "warmup", count: mission.blocks.warmup.length },
    { key: "focus", count: mission.blocks.focus.length },
    { key: "review", count: mission.blocks.review.length },
    { key: "stretch", count: mission.blocks.stretch.length },
  ];
  const blockEntries = rawBlocks.filter((b) => b.count > 0);

  return (
    <AppShell>
      <div className="space-y-7">
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD9CE] pb-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827] sm:text-3xl">
              Today&apos;s Mission
            </h1>
            <p className="text-sm text-[#4B5563] tabular-nums">
              {mission.isWelcomeBack
                ? "Welcome back. Let us start with a short 10-minute refresher."
                : `${mission.allItems.length} targeted items (~${mission.estimatedMinutes} min of your ${dailyMinutes} min goal)`}
            </p>
          </div>

          <Link
            to="/progress"
            className="rounded-lg border border-[#DDD9CE] bg-white px-3.5 py-2 text-right transition-colors hover:bg-[#ECEAE3]"
          >
            <p className="text-[11px] font-medium text-[#4B5563]">Predicted UTME</p>
            <p className="font-display text-lg font-extrabold text-[#111827] tabular-nums">
              {prediction.total_low} to {prediction.total_high}
            </p>
          </Link>
        </section>

        {diagnosedSubjects.length === 0 && (
          <section className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#111827]">
                  Run your first subject checkup
                </p>
                <p className="text-xs text-[#4B5563]">
                  Kleva becomes much smarter once it measures your starting level on{" "}
                  {selectedSubjects.join(", ")}.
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

        <section className="space-y-3">
          <div className="divide-y divide-[#DDD9CE] rounded-xl border border-[#DDD9CE] bg-white">
            {blockEntries.length === 0 ? (
              <div className="p-5 text-sm text-[#4B5563]">
                All starter mission items are completed for today. Pick any topic in{" "}
                <Link to="/progress" className="font-semibold text-[#064E3B] underline">
                  Weakness Report
                </Link>{" "}
                for extra practice or try a CBT Mock.
              </div>
            ) : (
              blockEntries.map(({ key, count }) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-[#111827]">
                      {BLOCK_LABELS[key].title}
                    </p>
                    <p className="text-xs text-[#4B5563]">
                      {BLOCK_LABELS[key].subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-md bg-[#ECEAE3] px-2.5 py-1 text-xs font-semibold text-[#111827] tabular-nums">
                    {count} {count === 1 ? "item" : "items"}
                  </span>
                </div>
              ))
            )}
          </div>

          {mission.allItems.length > 0 && (
            <Link
              to="/practice?mode=mission"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
            >
              <Flame className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Start Today&apos;s Mission</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </section>

        <section className="grid gap-3 pt-2 sm:grid-cols-2">
          <Link
            to="/mock"
            className="flex min-h-16 items-center justify-between rounded-xl border border-[#DDD9CE] bg-white p-4 transition-colors hover:border-[#064E3B]"
          >
            <div className="flex items-center gap-3">
              <ClipboardList className="h-5 w-5 text-[#064E3B]" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#111827]">CBT Mock Exam</p>
                <p className="text-xs text-[#4B5563]">
                  {mission.suggestMock ? "Recommended this week" : "Timed 4-subject simulator"}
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
              <BookOpen className="h-5 w-5 text-[#064E3B]" aria-hidden="true" />
              <div>
                <p className="text-sm font-bold text-[#111827]">Subjects &amp; Goal</p>
                <p className="text-xs text-[#4B5563]">
                  {selectedSubjects.join(", ")} ({dailyMinutes} min/day)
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
