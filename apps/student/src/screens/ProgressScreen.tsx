import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Target,
  TrendingUp,
} from "lucide-react";
import type { SubjectCode } from "@kleva/content-schema";
import { AppShell } from "../components/AppShell";
import { MasteryBadge } from "../components/MasteryBadge";
import { useKlevaStore } from "../store/useKlevaStore";

const SUBJECT_NAMES: Record<SubjectCode, string> = {
  ENG: "Use of English",
  MTH: "Mathematics",
  BIO: "Biology",
  CHM: "Chemistry",
  PHY: "Physics",
};

export function ProgressScreen() {
  const {
    targetScore,
    selectedSubjects,
    responses,
    getPrediction,
    getWeaknesses,
    resetProgress,
  } = useKlevaStore();

  const [confirmReset, setConfirmReset] = useState(false);

  const prediction = getPrediction();
  const weaknesses = getWeaknesses();
  const topFixes = weaknesses.slice(0, 3);

  const lowPct = Math.min(100, Math.max(0, (prediction.total_low / 400) * 100));
  const highPct = Math.min(100, Math.max(lowPct, (prediction.total_high / 400) * 100));
  const targetPct = Math.min(100, Math.max(0, (targetScore / 400) * 100));

  const statusMeta = {
    on_track: {
      label: "On track for your target",
      classes: "bg-emerald-50 text-[#047857] border-emerald-200",
      Icon: CheckCircle2,
    },
    close: {
      label: "Close to target, keep pushing",
      classes: "bg-amber-50 text-[#B45309] border-amber-200",
      Icon: TrendingUp,
    },
    behind: {
      label: "Below target, focus on weak topics",
      classes: "bg-red-50 text-[#B91C1C] border-red-200",
      Icon: AlertTriangle,
    },
  }[prediction.status];

  const StatusIcon = statusMeta.Icon;

  return (
    <AppShell>
      <div className="space-y-8">
        <section className="space-y-4 border-b border-[#DDD9CE] pb-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
                Weakness Report
              </h1>
              <p className="text-sm text-[#4B5563]">
                Estimated from {responses.length} answered item(s) across your 4 subjects.
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusMeta.classes}`}
            >
              <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#4B5563]">
                  Predicted UTME score range
                </p>
                <p className="font-display text-3xl font-extrabold tracking-tight text-[#111827] tabular-nums sm:text-4xl">
                  {prediction.total_low} to {prediction.total_high}
                  <span className="ml-1.5 text-sm font-semibold text-[#4B5563]">
                    / 400
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563]">
                  <Target className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                  <span>Target</span>
                </p>
                <p className="font-display text-xl font-bold text-[#111827] tabular-nums">
                  {targetScore}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="relative h-3 w-full rounded-full bg-[#ECEAE3]">
                <div
                  className="absolute inset-y-0 rounded-full bg-[#064E3B]"
                  style={{
                    left: `${lowPct}%`,
                    width: `${Math.max(3, highPct - lowPct)}%`,
                  }}
                />
                <div
                  className="absolute -top-1 bottom-0 w-1 rounded-full bg-[#D97706]"
                  style={{ left: `${targetPct}%` }}
                  title={`Target: ${targetScore}`}
                />
              </div>
              <div className="flex justify-between text-[11px] font-medium text-[#4B5563] tabular-nums">
                <span>0</span>
                <span>200</span>
                <span>400</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#ECEAE3] pt-4 sm:grid-cols-4">
              {prediction.subjects.map((subj) => (
                <div key={subj.subject}>
                  <p className="text-xs text-[#4B5563]">
                    {SUBJECT_NAMES[subj.subject]}
                  </p>
                  <p className="font-display text-lg font-bold text-[#111827] tabular-nums">
                    {Math.round(subj.blended_score)}
                    <span className="text-xs font-normal text-[#4B5563]"> / 100</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[#111827]">
              Fastest marks to recover
            </h2>
            <span className="text-xs text-[#4B5563]">
              Ranked by JAMB exam weight and gap
            </span>
          </div>

          <div className="divide-y divide-[#DDD9CE] rounded-xl border border-[#DDD9CE] bg-white">
            {topFixes.map((topic) => (
              <div
                key={topic.subtopic_id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#064E3B]">
                      {topic.subject}
                    </span>
                    <span className="text-sm font-semibold text-[#111827]">
                      {topic.name}
                    </span>
                    <MasteryBadge band={topic.band} />
                  </div>
                  <p className="text-xs text-[#4B5563] tabular-nums">
                    Current mastery: {topic.mastery}%, Exam weight:{" "}
                    {Math.round(topic.jamb_weight * 100)}%
                    {topic.needs_check ? " (Check prerequisite first)" : ""}
                  </p>
                </div>

                <Link
                  to={`/practice?subtopic=${encodeURIComponent(topic.subtopic_id)}`}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
                >
                  <span>Practise this</span>
                  <ArrowRight className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#111827]">
            Full topic mastery breakdown
          </h2>

          {selectedSubjects.map((subject) => {
            const subtopics = weaknesses.filter((w) => w.subject === subject);
            return (
              <div key={subject} className="space-y-2">
                <h3 className="text-sm font-bold text-[#111827]">
                  {SUBJECT_NAMES[subject]}
                </h3>
                <div className="divide-y divide-[#DDD9CE] rounded-xl border border-[#DDD9CE] bg-white">
                  {subtopics.map((item) => (
                    <div
                      key={item.subtopic_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="truncate text-sm font-medium text-[#111827]">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#ECEAE3]">
                            <div
                              className="h-full bg-[#064E3B]"
                              style={{ width: `${Math.max(4, item.mastery)}%` }}
                            />
                          </div>
                          <span className="text-xs text-[#4B5563] tabular-nums">
                            {item.mastery}%
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <MasteryBadge band={item.band} />
                        <Link
                          to={`/practice?subtopic=${encodeURIComponent(item.subtopic_id)}`}
                          className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-xs font-semibold text-[#064E3B] hover:bg-[#ECEAE3]"
                        >
                          Drill
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>

        <section className="border-t border-[#DDD9CE] pt-5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-[#4B5563] hover:text-[#B91C1C]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset local study data</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs font-medium text-[#B91C1C]">
                Clear all saved answers, checkups, and mock history on this browser?
              </p>
              <button
                type="button"
                onClick={() => {
                  void resetProgress();
                  setConfirmReset(false);
                }}
                className="min-h-11 cursor-pointer rounded-lg bg-[#B91C1C] px-3.5 text-xs font-semibold text-white"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-white px-3.5 text-xs font-semibold text-[#111827]"
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
