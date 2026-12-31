import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Check, Lock } from "lucide-react";
import type { SubjectCode } from "@kleva/content-schema";
import { KlevaLogo } from "../components/KlevaLogo";
import { useKlevaStore } from "../store/useKlevaStore";

const ELECTIVE_OPTIONS: {
  code: Exclude<SubjectCode, "ENG">;
  label: string;
  count: number;
}[] = [
  { code: "MTH", label: "Mathematics", count: 40 },
  { code: "BIO", label: "Biology", count: 40 },
  { code: "CHM", label: "Chemistry", count: 40 },
  { code: "PHY", label: "Physics", count: 40 },
];

const TARGET_PRESETS = [220, 250, 280, 310];
const TIME_PRESETS = [15, 30, 45, 60];

export function OnboardingScreen() {
  const navigate = useNavigate();
  const { selectedSubjects, targetScore, dailyMinutes, saveSetup } = useKlevaStore();

  const [electives, setElectives] = useState<Exclude<SubjectCode, "ENG">[]>(() => {
    const filtered = selectedSubjects.filter(
      (s): s is Exclude<SubjectCode, "ENG"> => s !== "ENG",
    );
    return filtered.length === 3 ? filtered : ["MTH", "CHM", "PHY"];
  });
  const [target, setTarget] = useState(targetScore);
  const [minutes, setMinutes] = useState(dailyMinutes);
  const [saving, setSaving] = useState(false);

  function toggleElective(code: Exclude<SubjectCode, "ENG">) {
    setElectives((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), code];
      }
      return [...prev, code];
    });
  }

  async function handleStart(destination: string) {
    if (electives.length !== 3) return;
    setSaving(true);
    await saveSetup(["ENG", ...electives], target, minutes);
    setSaving(false);
    navigate(destination);
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] text-[#111827]">
      <header className="border-b border-[#DDD9CE]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <KlevaLogo />
          <span className="text-xs font-medium text-[#4B5563]">
            UTME 2027 (Free Access)
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="border-b border-[#DDD9CE] pb-8">
          <div className="max-w-xl space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
              Find out what is costing you marks before exam day.
            </h1>
            <p className="text-base leading-relaxed text-[#4B5563]">
              Pick your 4 UTME subjects and daily study time. Run a short adaptive checkup with no
              account required, then get a study plan built around your weak topics.
            </p>
          </div>
        </div>

        <section className="space-y-4 border-b border-[#DDD9CE] py-7">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-bold text-[#111827]">
              1. Your 4 UTME subjects
            </h2>
            <span className="text-xs font-medium text-[#4B5563] tabular-nums">
              {1 + electives.length} of 4 selected
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex min-h-14 items-center justify-between rounded-lg border border-[#064E3B] bg-[#064E3B] px-4 py-3 text-white">
              <div>
                <p className="text-sm font-semibold">Use of English</p>
                <p className="text-xs text-emerald-100">Compulsory, 60 questions</p>
              </div>
              <Lock className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            </div>

            {ELECTIVE_OPTIONS.map((sub) => {
              const active = electives.includes(sub.code);
              return (
                <button
                  key={sub.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleElective(sub.code)}
                  className={`flex min-h-14 cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                    active
                      ? "border-[#064E3B] bg-white text-[#111827]"
                      : "border-[#DDD9CE] bg-[#FAF9F5] text-[#4B5563] hover:border-[#9CA3AF]"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{sub.label}</p>
                    <p className="text-xs text-[#4B5563] tabular-nums">
                      {sub.count} questions
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition-colors ${
                      active
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-white text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid gap-8 border-b border-[#DDD9CE] py-7 sm:grid-cols-2">
          <div className="space-y-3">
            <label
              htmlFor="target-score-input"
              className="block text-base font-bold text-[#111827]"
            >
              2. Target UTME score
            </label>
            <div className="grid grid-cols-4 gap-2">
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTarget(preset)}
                  className={`min-h-11 cursor-pointer rounded-lg border text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                    target === preset
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <input
                id="target-score-input"
                name="targetScore"
                type="number"
                inputMode="numeric"
                min={140}
                max={400}
                value={target}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (!Number.isNaN(val)) setTarget(Math.min(400, Math.max(0, val)));
                }}
                className="min-h-11 w-28 rounded-lg border border-[#DDD9CE] bg-white px-3 text-sm font-semibold tabular-nums text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
              />
              <span className="text-xs text-[#4B5563]">out of 400</span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-base font-bold text-[#111827]">3. Daily study time</p>
            <div className="grid grid-cols-2 gap-2">
              {TIME_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setMinutes(mins)}
                  className={`min-h-11 cursor-pointer rounded-lg border text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                    minutes === mins
                      ? "border-[#064E3B] bg-[#064E3B] text-white"
                      : "border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {mins} min / day
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-3 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            disabled={electives.length !== 3 || saving}
            onClick={() => handleStart("/diagnostic")}
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <span>
              {electives.length === 3
                ? saving
                  ? "Saving setup…"
                  : "Start Subject Checkup"
                : `Pick ${3 - electives.length} more subject(s)`}
            </span>
            <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
          </button>

          <Link
            to="/today"
            onClick={(e) => {
              if (electives.length === 3) {
                e.preventDefault();
                void handleStart("/today");
              }
            }}
            className="inline-flex min-h-11 items-center justify-center text-sm font-medium text-[#4B5563] underline-offset-4 hover:text-[#111827] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
          >
            Skip checkup and open Today&apos;s Mission
          </Link>
        </div>
      </main>
    </div>
  );
}
