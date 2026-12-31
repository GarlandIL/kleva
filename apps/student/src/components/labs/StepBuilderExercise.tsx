import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import type { InteractiveBlank } from "@kleva/content-schema";
import { MathText } from "../MathText";

interface StepBuilderExerciseProps {
  problem: string;
  blanks: readonly InteractiveBlank[];
}

export function StepBuilderExercise({ problem, blanks }: StepBuilderExerciseProps) {
  const [picks, setPicks] = useState<Record<string, string>>({});

  return (
    <div className="my-6 space-y-5 border-l-2 border-[#064E3B] pl-4 sm:pl-5">
      <div className="space-y-1">
        <p className="text-xs font-bold text-[#064E3B]">Try building the steps</p>
        <p className="text-sm font-semibold text-[#111827]">
          <MathText text={problem} />
        </p>
      </div>

      <div className="space-y-4">
        {blanks.map((blank, idx) => {
          const picked = picks[blank.id];
          const isRight = picked === blank.answer;
          const wrongFeedback =
            picked && !isRight
              ? blank.feedback_by_option[picked] ??
                "Look closely at the rule in the step above and try another choice."
              : null;

          return (
            <div key={blank.id} className="space-y-2 border-t border-[#ECEAE3] pt-3">
              <p className="text-xs font-medium text-[#111827]">
                <span className="font-bold text-[#064E3B]">Step {idx + 1}. </span>
                <MathText text={blank.prompt} />
              </p>

              <div className="flex flex-wrap gap-2">
                {blank.options.map((opt) => {
                  const chosen = picked === opt;
                  const optRight = chosen && opt === blank.answer;
                  const optWrong = chosen && opt !== blank.answer;

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setPicks((prev) => ({ ...prev, [blank.id]: opt }))
                      }
                      className={`min-h-11 cursor-pointer rounded-lg border px-3.5 text-xs font-semibold transition-colors ${
                        optRight
                          ? "border-[#047857] bg-[#047857] text-white"
                          : optWrong
                            ? "border-[#B91C1C] bg-red-50 text-[#B91C1C]"
                            : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]"
                      }`}
                    >
                      <MathText text={opt} />
                    </button>
                  );
                })}
              </div>

              {isRight && (
                <p className="flex items-start gap-1.5 text-xs font-medium text-[#047857]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    <MathText text={blank.correct_feedback} />
                  </span>
                </p>
              )}

              {wrongFeedback && (
                <p className="flex items-start gap-1.5 text-xs font-medium text-[#B91C1C]">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    <MathText text={wrongFeedback} />
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
