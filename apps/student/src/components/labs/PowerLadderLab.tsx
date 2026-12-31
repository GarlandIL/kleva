import { useState } from "react";
import { ArrowDown, RotateCcw } from "lucide-react";
import { MathText } from "../MathText";

const BASES = [2, 3, 5, 10] as const;
const EXPONENTS = [4, 3, 2, 1, 0, -1, -2, -3] as const;

const FRACTION_DEMOS = [
  {
    expr: "27^{2/3}",
    base: 27,
    root: 3,
    rootVal: 3,
    power: 2,
    negative: false,
    result: "9",
  },
  {
    expr: "27^{-2/3}",
    base: 27,
    root: 3,
    rootVal: 3,
    power: 2,
    negative: true,
    result: "\\frac{1}{9}",
  },
  {
    expr: "16^{-3/4}",
    base: 16,
    root: 4,
    rootVal: 2,
    power: 3,
    negative: true,
    result: "\\frac{1}{8}",
  },
];

function formatExpanded(base: number, exp: number): string {
  if (exp === 0) return `1 (divide ${base}^1 by ${base})`;
  if (exp > 0) {
    return Array.from({ length: exp }, () => String(base)).join(" × ");
  }
  const denom = Array.from({ length: Math.abs(exp) }, () => String(base)).join(" × ");
  return `1 / (${denom})`;
}

function formatValue(base: number, exp: number): string {
  if (exp >= 0) {
    return String(Math.pow(base, exp));
  }
  return `1 / ${Math.pow(base, Math.abs(exp))}`;
}

function ordinalRoot(n: number): string {
  if (n === 2) return "2nd";
  if (n === 3) return "3rd";
  return `${n}th`;
}

export function PowerLadderLab() {
  const [mode, setMode] = useState<"ladder" | "fraction">("ladder");
  const [base, setBase] = useState<number>(2);
  const [selectedExp, setSelectedExp] = useState<number>(0);
  const [fracIndex, setFracIndex] = useState(0);
  const [fracStep, setFracStep] = useState<1 | 2 | 3>(1);

  const demo = FRACTION_DEMOS[fracIndex]!;

  return (
    <div className="my-6 rounded-xl border border-[#DDD9CE] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEAE3] pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("ladder")}
            className={`min-h-11 cursor-pointer border-b-2 px-2 text-xs font-bold transition-colors ${
              mode === "ladder"
                ? "border-[#064E3B] text-[#064E3B]"
                : "border-transparent text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            Zero &amp; Negative Ladder
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("fraction");
              setFracStep(1);
            }}
            className={`min-h-11 cursor-pointer border-b-2 px-2 text-xs font-bold transition-colors ${
              mode === "fraction"
                ? "border-[#064E3B] text-[#064E3B]"
                : "border-transparent text-[#4B5563] hover:text-[#111827]"
            }`}
          >
            Root-First Fraction Lab
          </button>
        </div>

        {mode === "ladder" && (
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-[#4B5563]">Base:</span>
            {BASES.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBase(b)}
                className={`min-h-11 min-w-11 cursor-pointer rounded-lg border text-xs font-bold tabular-nums transition-colors ${
                  base === b
                    ? "border-[#064E3B] bg-[#064E3B] text-white"
                    : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827] hover:bg-[#ECEAE3]"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        )}
      </div>

      {mode === "ladder" ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
            <span>
              Tap any rung or step down. Moving one row down divides by{" "}
              <strong className="text-[#111827]">{base}</strong>.
            </span>
            <button
              type="button"
              onClick={() => setSelectedExp((e) => Math.max(-3, e - 1))}
              disabled={selectedExp <= -3}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#064E3B] bg-white px-3 text-xs font-semibold text-[#064E3B] hover:bg-[#EDF5F2] disabled:opacity-40"
            >
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Divide by {base} (exp - 1)</span>
            </button>
          </div>

          <div className="divide-y divide-[#ECEAE3] border-y border-[#DDD9CE]">
            {EXPONENTS.map((exp) => {
              const active = exp === selectedExp;
              return (
                <button
                  key={exp}
                  type="button"
                  onClick={() => setSelectedExp(exp)}
                  className={`grid min-h-11 w-full cursor-pointer grid-cols-12 items-center gap-2 px-3 py-2 text-left text-xs transition-colors ${
                    active
                      ? "border-l-4 border-l-[#064E3B] bg-[#FAF9F5] font-semibold text-[#111827]"
                      : "text-[#4B5563] hover:bg-[#FAF9F5]/60"
                  }`}
                >
                  <span className="col-span-3 font-mono font-bold text-[#111827] tabular-nums">
                    {base}^{exp}
                  </span>
                  <span className="col-span-6 truncate text-[11px] tabular-nums">
                    {formatExpanded(base, exp)}
                  </span>
                  <span
                    className={`col-span-3 text-right font-mono font-bold tabular-nums ${
                      exp < 0 ? "text-[#B45309]" : "text-[#064E3B]"
                    }`}
                  >
                    = {formatValue(base, exp)}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs leading-relaxed text-[#4B5563]">
            {selectedExp === 0
              ? `Notice why ${base}^0 equals 1: stepping down from ${base}^1 (${base}) divides ${base} by ${base}, leaving 1.`
              : selectedExp < 0
                ? `Notice ${base}^${selectedExp} = ${formatValue(base, selectedExp)} is positive, NEVER negative. Dividing 1 repeatedly by ${base} produces smaller fractions.`
                : `${base}^${selectedExp} multiplies ${selectedExp} copies of ${base} together to reach ${formatValue(base, selectedExp)}.`}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {FRACTION_DEMOS.map((d, i) => (
                <button
                  key={d.expr}
                  type="button"
                  onClick={() => {
                    setFracIndex(i);
                    setFracStep(1);
                  }}
                  className={`min-h-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                    fracIndex === i
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-[#FAF9F5] text-[#111827]"
                  }`}
                >
                  <MathText text={`$${d.expr}$`} />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFracStep(1)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-2.5 border-l-2 border-[#064E3B] pl-4 text-sm">
            <p className="font-bold text-[#111827]">
              Evaluate <MathText text={`$${demo.expr}$`} /> without a calculator:
            </p>
            <p className="text-xs text-[#111827]">
              <strong>Step 1 (Take bottom {ordinalRoot(demo.root)} root first):</strong>{" "}
              <MathText
                text={`$\\sqrt[${demo.root}]{${demo.base}} = ${demo.rootVal}$`}
              />
            </p>
            {fracStep >= 2 && (
              <p className="text-xs text-[#111827]">
                <strong>Step 2 (Apply top power {demo.power}):</strong>{" "}
                <MathText
                  text={`$${demo.rootVal}^{${demo.power}} = ${Math.pow(demo.rootVal, demo.power)}$`}
                />
              </p>
            )}
            {fracStep >= 3 && (
              <p className="text-xs font-semibold text-[#064E3B]">
                <strong>
                  Step 3 ({demo.negative ? "Flip for minus exponent" : "Final answer"}):
                </strong>{" "}
                <MathText text={`$${demo.expr} = ${demo.result}$`} />
              </p>
            )}
          </div>

          {fracStep < 3 && (
            <button
              type="button"
              onClick={() => setFracStep((s) => (s === 1 ? 2 : 3))}
              className="min-h-11 cursor-pointer rounded-lg border border-[#064E3B] bg-white px-4 text-xs font-semibold text-[#064E3B] hover:bg-[#EDF5F2]"
            >
              Next build step ({fracStep + 1} of 3)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
