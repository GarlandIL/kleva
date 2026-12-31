import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  calculateAdmissionAggregate,
  QUOTA_LABELS,
  type OLevelGrade,
} from "@kleva/engine";
import { AppShell } from "../components/AppShell";
import { MasteryBadge } from "../components/MasteryBadge";
import { getSubtopicMetaList, SUBJECT_CATALOG, SUBJECT_NAME_MAP } from "../data/catalog";
import { useKlevaStore } from "../store/useKlevaStore";

const OLEVEL_OPTIONS: OLevelGrade[] = ["A1", "B2", "B3", "C4", "C5", "C6"];

export function ProgressScreen() {
  const {
    targetScore,
    selectedSubjects,
    responses,
    olevelGrades,
    constrainedMinutesPerDay,
    saveOLevelGrades,
    setConstrainedMinutes,
    getTargetCourse,
    getUniversityFits,
    getStudyPlan,
    getPrediction,
    getWeaknesses,
    getPacing,
    resetProgress,
  } = useKlevaStore();

  const [postUtmeEstimate, setPostUtmeEstimate] = useState(70);
  const [confirmReset, setConfirmReset] = useState(false);

  const prediction = getPrediction();
  const weaknesses = getWeaknesses();
  const pacing = getPacing();
  const targetCourse = getTargetCourse();
  const universityFits = getUniversityFits();
  const studyPlan = getStudyPlan();
  const topFixes = weaknesses.slice(0, 3);
  const subtopicNameById = new Map(
    getSubtopicMetaList(SUBJECT_CATALOG.map((s) => s.code)).map((m) => [m.id, m.name]),
  );

  const lowPct = Math.min(100, Math.max(0, (prediction.total_low / 400) * 100));
  const highPct = Math.min(100, Math.max(lowPct, (prediction.total_high / 400) * 100));
  const targetPct = Math.min(96, Math.max(4, (targetScore / 400) * 100));

  const aggregate = calculateAdmissionAggregate({
    utmeScore: prediction.total_mid,
    postUtmeScore: postUtmeEstimate,
    olevelGrades,
  });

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
      label: "Below target, fix weak topics",
      classes: "bg-red-50 text-[#B91C1C] border-red-200",
      Icon: AlertTriangle,
    },
  }[prediction.status];

  const StatusIcon = statusMeta.Icon;

  return (
    <AppShell>
      <div className="min-w-0 max-w-full space-y-8 overflow-x-hidden">
        <section className="space-y-4 border-b border-[#DDD9CE] pb-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
                Weakness Report
              </h1>
              <p className="text-sm text-[#4B5563]">
                {targetCourse ? `${targetCourse.name} goal` : "UTME prediction"} based on{" "}
                {responses.length} answered item(s).
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusMeta.classes}`}
            >
              <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{statusMeta.label}</span>
            </span>
          </div>

          <div className="space-y-5 rounded-xl border border-[#DDD9CE] bg-white p-5">
            <div>
              <p className="text-xs font-medium text-[#4B5563]">Predicted:</p>
              <p className="font-display text-3xl font-extrabold tracking-tight text-[#111827] tabular-nums sm:text-4xl">
                {prediction.total_low} - {prediction.total_high}{" "}
                <span className="text-base font-semibold text-[#4B5563]">/ 400</span>
              </p>
            </div>

            <div className="relative pt-7 pb-5">
              <div
                className="absolute top-0 -translate-x-1/2 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#B45309] whitespace-nowrap"
                style={{ left: `${targetPct}%` }}
              >
                Target: {targetScore}
              </div>

              <div className="relative h-3 w-full rounded-full bg-[#ECEAE3]">
                <div
                  className="absolute inset-y-0 rounded-full bg-[#064E3B]"
                  style={{
                    left: `${lowPct}%`,
                    width: `${Math.max(3, highPct - lowPct)}%`,
                  }}
                />
                <div
                  className="absolute -top-1.5 -bottom-1.5 w-0.5 bg-[#D97706]"
                  style={{ left: `${targetPct}%` }}
                  aria-label={`Target ${targetScore}`}
                />
              </div>

              <div
                className="absolute bottom-0 -translate-x-1/2 text-[11px] font-semibold tabular-nums text-[#4B5563]"
                style={{ left: `${lowPct}%` }}
              >
                {prediction.total_low}
              </div>
              <div
                className="absolute bottom-0 -translate-x-1/2 text-[11px] font-semibold tabular-nums text-[#4B5563]"
                style={{ left: `${highPct}%` }}
              >
                {prediction.total_high}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#ECEAE3] pt-4 sm:grid-cols-4">
              {prediction.subjects.map((subj) => (
                <div key={subj.subject}>
                  <p className="text-xs text-[#4B5563]">
                    {SUBJECT_NAME_MAP[subj.subject]}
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

        <section className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#111827]">
                  Prescribed Daily Study Time
                </h2>
              </div>
            </div>

            <p className="font-display text-2xl font-extrabold text-[#064E3B] tabular-nums">
              {studyPlan.minMinutesPerDay} to {studyPlan.maxMinutesPerDay}{" "}
              <span className="text-sm font-semibold text-[#4B5563]">mins / day</span>
            </p>
            <p className="text-xs leading-relaxed text-[#4B5563]">{studyPlan.rationale}</p>

            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[#FAF9F5] p-2.5 text-[11px] text-[#4B5563] tabular-nums">
              <span>Warm-up: {studyPlan.stageSplit.warmUp}m</span>
              <span>Main Focus: {studyPlan.stageSplit.mainFocus}m</span>
              <span>Memory Review: {studyPlan.stageSplit.memoryReview}m</span>
              <span>Timed Drills: {studyPlan.stageSplit.stretch}m</span>
            </div>

            <div className="space-y-1.5 border-t border-[#ECEAE3] pt-2.5">
              <p className="text-[11px] font-semibold text-[#4B5563]">
                Tight schedule check (if you have less time):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => void setConstrainedMinutes(m)}
                    className={`min-h-11 cursor-pointer rounded-md border px-2.5 text-xs font-semibold tabular-nums ${
                      constrainedMinutesPerDay === m
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                    }`}
                  >
                    Only {m}m/day
                  </button>
                ))}
                {constrainedMinutesPerDay !== null && (
                  <button
                    type="button"
                    onClick={() => void setConstrainedMinutes(null)}
                    className="min-h-11 cursor-pointer rounded-md border border-[#DDD9CE] px-2.5 text-xs font-semibold text-[#4B5563]"
                  >
                    Clear
                  </button>
                )}
              </div>
              {studyPlan.constraintRealityCheck && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-[#92400E]">
                  {studyPlan.constraintRealityCheck}
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#064E3B]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#111827]">
                University Quota Reality
              </h2>
            </div>
            <p className="text-xs text-[#4B5563]">
              {targetCourse ? targetCourse.name : "Target course"} cut-off fit across your
              quota bracket (Merit 45%, Catchment 35%, ELDS 20%).
            </p>
            <div className="space-y-2">
              {universityFits.slice(0, 3).map(({ rule, fit, gap }) => (
                <div
                  key={rule.institution.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#ECEAE3] bg-[#FAF9F5] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[#111827]">
                      {rule.institution.short_name} ({rule.targetCutoff}+)
                    </p>
                    <p className="truncate text-[11px] text-[#4B5563]">
                      {QUOTA_LABELS[rule.quotaBracket]}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                      fit === "safety"
                        ? "bg-emerald-50 text-[#047857]"
                        : fit === "target"
                          ? "bg-amber-50 text-[#B45309]"
                          : "bg-red-50 text-[#B91C1C]"
                    }`}
                  >
                    {fit === "safety"
                      ? `Safety (+${Math.abs(gap)})`
                      : fit === "target"
                        ? `Target (${gap > 0 ? `-${gap}` : "on mark"})`
                        : `Reach (-${gap})`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold text-[#111827]">
              Top 3 Fastest Score Wins
            </h2>
            <span className="text-xs text-[#4B5563]">Highest exam weight x gap</span>
          </div>

          <div className="space-y-2.5">
            {topFixes.map((topic, idx) => {
              const ptsPotential = Math.max(4, Math.round(topic.impact_score * 100));
              return (
                <div
                  key={topic.subtopic_id}
                  className="flex flex-col gap-3 rounded-xl border border-[#DDD9CE] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#111827] tabular-nums">
                        {idx + 1}. {topic.name}
                      </span>
                      <MasteryBadge band={topic.band} />
                    </div>
                    <p className="text-xs font-medium text-[#4B5563] tabular-nums">
                      {SUBJECT_NAME_MAP[topic.subject]} (+{ptsPotential} pts potential
                      {topic.needs_check ? ", check prerequisite first" : ""})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/learn/${encodeURIComponent(topic.subtopic_id)}`}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-4 text-xs font-semibold text-[#064E3B] hover:border-[#064E3B]"
                    >
                      Learn concept
                    </Link>
                    <Link
                      to={`/practice?subtopic=${encodeURIComponent(topic.subtopic_id)}`}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
                    >
                      <span>Practise this</span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#064E3B]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#111827]">Exam Pacing Radar</h2>
            </div>
            <p className="text-xs text-[#4B5563]">
              UTME gives 120 minutes for 180 questions (target: 40s per question).
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-extrabold tabular-nums text-[#111827]">
                {pacing.total_measured > 0 ? `${pacing.avg_seconds_per_question}s` : "--"}
              </span>
              <span className="text-xs text-[#4B5563]">average per question</span>
            </div>
            {pacing.slowest_topics.length > 0 && (
              <div className="space-y-1 border-t border-[#ECEAE3] pt-2 text-xs text-[#4B5563]">
                <p className="font-semibold text-[#111827]">Slowest topics:</p>
                {pacing.slowest_topics.slice(0, 2).map((t) => (
                  <p key={t.subtopic_id} className="tabular-nums">
                    {subtopicNameById.get(t.subtopic_id) ?? t.subtopic_id}: {t.avg_seconds}s avg
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#111827]">
                Admission Aggregate Estimator
              </h2>
            </div>
            <p className="text-xs text-[#4B5563]">
              50% UTME ({prediction.total_mid}) + 30% Post-UTME + 20% O&apos;Level (5 credits).
            </p>

            <div className="grid grid-cols-5 gap-1.5">
              {olevelGrades.map((grade, i) => (
                <label key={i} className="block text-center">
                  <span className="sr-only">O&apos;Level Subject {i + 1}</span>
                  <select
                    value={grade}
                    onChange={(e) => {
                      const next = [...olevelGrades];
                      next[i] = e.target.value as OLevelGrade;
                      void saveOLevelGrades(next);
                    }}
                    className="min-h-11 w-full rounded-md border border-[#DDD9CE] bg-[#FAF9F5] px-1 text-xs font-bold text-[#111827]"
                  >
                    {OLEVEL_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <label className="block space-y-1">
              <span className="flex justify-between text-xs font-medium text-[#4B5563] tabular-nums">
                <span>Expected Post-UTME score</span>
                <strong className="text-[#111827]">{postUtmeEstimate} / 100</strong>
              </span>
              <input
                type="range"
                min={30}
                max={95}
                value={postUtmeEstimate}
                onChange={(e) => setPostUtmeEstimate(Number(e.target.value))}
                className="min-h-11 w-full cursor-pointer accent-[#064E3B]"
              />
            </label>

            <div className="flex items-baseline justify-between border-t border-[#ECEAE3] pt-2">
              <span className="text-xs font-semibold text-[#4B5563]">
                Estimated Aggregate
              </span>
              <span className="font-display text-2xl font-extrabold tabular-nums text-[#064E3B]">
                {aggregate.totalAggregate}%
              </span>
            </div>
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
                  {SUBJECT_NAME_MAP[subject]}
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

                      <div className="flex shrink-0 items-center gap-1.5">
                        <MasteryBadge band={item.band} />
                        <Link
                          to={`/learn/${encodeURIComponent(item.subtopic_id)}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[#DDD9CE] px-3 text-xs font-semibold text-[#111827] hover:border-[#064E3B] hover:text-[#064E3B]"
                        >
                          Learn
                        </Link>
                        <Link
                          to={`/practice?subtopic=${encodeURIComponent(item.subtopic_id)}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-xs font-semibold text-[#064E3B] hover:bg-[#ECEAE3]"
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
