import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Lightbulb,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import type { InteractiveLesson, OptionKey } from "@kleva/content-schema";
import { MathText } from "./MathText";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

interface InteractiveLessonDeckProps {
  lesson: InteractiveLesson;
  onStartPractice: () => void;
  onRefreshAi?: () => Promise<void>;
  refreshingAi?: boolean;
}

export function InteractiveLessonDeck({
  lesson,
  onStartPractice,
  onRefreshAi,
  refreshingAi = false,
}: InteractiveLessonDeckProps) {
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);
  const [revealedSteps, setRevealedSteps] = useState(1);
  const [revealedMicroAnswers, setRevealedMicroAnswers] = useState<Record<number, boolean>>(
    {},
  );
  const [checkChoice, setCheckChoice] = useState<OptionKey | null>(null);
  const [showHint, setShowHint] = useState(false);

  const checkSolved = checkChoice === lesson.checkpoint.answer;

  return (
    <section
      key={lesson.subtopic_id}
      className="animate-kleva-fade-up space-y-5 rounded-2xl border border-[#064E3B]/30 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEAE3] pb-4">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B]">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Interactive Concept Class</span>
          </div>
          <h2 className="text-lg font-extrabold text-[#111827]">{lesson.title}</h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[#E7F2EE] px-2.5 py-1 text-xs font-semibold text-[#064E3B] tabular-nums">
            Part {stage} of 4
          </span>
          {onRefreshAi && (
            <button
              type="button"
              disabled={refreshingAi}
              onClick={() => void onRefreshAi()}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-3 text-xs font-semibold text-[#111827] hover:bg-[#ECEAE3] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
              <span>{refreshingAi ? "Generating..." : "AI Fresh Class"}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5" aria-label="Lesson stages">
        {([
          { id: 1, label: "1. Idea" },
          { id: 2, label: "2. Steps" },
          { id: 3, label: "3. Check" },
          { id: 4, label: "4. Trick" },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStage(tab.id)}
            className={`min-h-11 cursor-pointer rounded-lg border px-1.5 text-[11px] font-semibold transition-colors sm:text-xs ${
              stage === tab.id
                ? "border-[#064E3B] bg-[#064E3B] text-white"
                : "border-[#DDD9CE] bg-[#FAF9F5] text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {stage === 1 && (
        <div className="animate-kleva-fade-up space-y-4">
          <p className="text-sm leading-relaxed text-[#111827]">
            <MathText text={lesson.intuition} />
          </p>

          <div className="rounded-xl border border-[#064E3B]/20 bg-[#EDF5F2] p-4 text-sm text-[#111827]">
            <p className="mb-1 text-xs font-bold text-[#064E3B]">Core Rule to Lock In</p>
            <p className="leading-relaxed font-medium">
              <MathText text={lesson.core_rule} />
            </p>
          </div>

          <div className="space-y-1.5 rounded-xl bg-[#FAF9F5] p-4 text-xs">
            <p className="font-bold text-[#B45309]">Common JAMB Traps</p>
            <ul className="list-disc space-y-1 pl-4 text-[#4B5563]">
              {lesson.common_traps.map((trap, i) => (
                <li key={i}>
                  <MathText text={trap} />
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setStage(2)}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
          >
            <span>Try Guided Walkthrough</span>
            <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </button>
        </div>
      )}

      {stage === 2 && (
        <div className="animate-kleva-fade-up space-y-4">
          <div className="rounded-xl border border-[#DDD9CE] bg-[#FAF9F5] p-4 text-sm font-semibold text-[#111827]">
            <MathText text={lesson.guided_example.prompt} />
          </div>

          <div className="space-y-3">
            {lesson.guided_example.steps.slice(0, revealedSteps).map((step, idx) => (
              <div
                key={idx}
                className="animate-kleva-fade-up space-y-2 rounded-xl border border-[#DDD9CE] bg-white p-4 text-xs"
              >
                <p className="font-bold text-[#064E3B]">
                  Step {idx + 1}: {step.title}
                </p>
                <p className="leading-relaxed text-[#111827]">
                  <MathText text={step.explanation} />
                </p>

                {step.check_prompt && step.check_answer && (
                  <div className="rounded-lg bg-[#FAF9F5] p-3">
                    <p className="font-semibold text-[#111827]">
                      Pause and check: <MathText text={step.check_prompt} />
                    </p>
                    {!revealedMicroAnswers[idx] ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedMicroAnswers((prev) => ({ ...prev, [idx]: true }))
                        }
                        className="mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#064E3B] bg-white px-3 text-xs font-semibold text-[#064E3B] hover:bg-[#EDF5F2]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reveal step check</span>
                      </button>
                    ) : (
                      <p className="mt-1.5 font-bold text-[#047857]">
                        Answer: <MathText text={step.check_answer} />
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          {revealedSteps < lesson.guided_example.steps.length ? (
            <button
              type="button"
              onClick={() => setRevealedSteps((s) => s + 1)}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#064E3B] bg-white px-5 text-sm font-semibold text-[#064E3B] hover:bg-[#EDF5F2]"
            >
              <span>Reveal Step {revealedSteps + 1}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStage(3)}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
            >
              <span>Check Your Understanding</span>
              <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {stage === 3 && (
        <div className="animate-kleva-fade-up space-y-4">
          <div className="rounded-xl border border-[#DDD9CE] bg-[#FAF9F5] p-4">
            <p className="mb-1 text-[11px] font-bold text-[#064E3B]">
              Untimed Concept Checkpoint
            </p>
            <p className="text-sm font-semibold text-[#111827]">
              <MathText text={lesson.checkpoint.question} />
            </p>
          </div>

          <div className="space-y-2">
            {OPTION_KEYS.map((key) => {
              const picked = checkChoice === key;
              const isAnswer = key === lesson.checkpoint.answer;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setCheckChoice(key)}
                  className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                    picked && isAnswer
                      ? "border-[#047857] bg-emerald-50"
                      : picked && !isAnswer
                        ? "border-[#B91C1C] bg-red-50"
                        : "border-[#DDD9CE] bg-white hover:border-[#064E3B]/50"
                  }`}
                >
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      picked && isAnswer
                        ? "border-[#047857] bg-[#047857] text-white"
                        : picked && !isAnswer
                          ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                          : "border-[#DDD9CE] bg-[#F6F5F0] text-[#4B5563]"
                    }`}
                  >
                    {key}
                  </span>
                  <span className="font-medium text-[#111827]">
                    <MathText text={lesson.checkpoint.options[key]} />
                  </span>
                </button>
              );
            })}
          </div>

          {checkChoice && !checkSolved && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-[#B91C1C]">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Not quite. Hint: <MathText text={lesson.checkpoint.hint} />
              </span>
            </div>
          )}

          {checkSolved && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-[#047857]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clean! You got the core concept right.</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {!checkSolved && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-4 text-xs font-semibold text-[#111827]"
              >
                <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                <span>{showHint ? "Hide hint" : "Show hint"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setStage(4)}
              className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
            >
              <span>Unlock UTME Speed Trick</span>
              <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </button>
          </div>

          {showHint && !checkSolved && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs text-[#92400E]">
              <MathText text={lesson.checkpoint.hint} />
            </p>
          )}
        </div>
      )}

      {stage === 4 && (
        <div className="animate-kleva-fade-up space-y-4">
          <div className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 text-sm text-[#111827]">
            <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#B45309]">
              <Zap className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
              <span>UTME Speed Shortcut (&lt; 35 seconds)</span>
            </p>
            <p className="leading-relaxed font-medium">
              <MathText text={lesson.speed_trick} />
            </p>
          </div>

          <button
            type="button"
            onClick={onStartPractice}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
          >
            <span>Start Timed Exam Practice Now</span>
            <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="text-right">
        <button
          type="button"
          onClick={onStartPractice}
          className="min-h-11 cursor-pointer text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
        >
          Skip class and go straight to questions
        </button>
      </div>
    </section>
  );
}
