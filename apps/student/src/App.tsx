import { useMemo, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ArrowRight, BookOpen, Check, Clock, Compass, Lock, Target } from "lucide-react";
import type { SubjectCode } from "@kleva/content-schema";
import { predictUtmeScore, type SubtopicMeta } from "@kleva/engine";
import { KlevaLogo } from "./components/KlevaLogo";
import { MathText } from "./components/MathText";

const ELECTIVE_SUBJECTS: {
  code: Exclude<SubjectCode, "ENG">;
  label: string;
  questions: number;
}[] = [
  { code: "MTH", label: "Mathematics", questions: 40 },
  { code: "BIO", label: "Biology", questions: 40 },
  { code: "CHM", label: "Chemistry", questions: 40 },
  { code: "PHY", label: "Physics", questions: 40 },
];

function OnboardingShell() {
  const [electives, setElectives] = useState<Exclude<SubjectCode, "ENG">[]>([
    "MTH",
    "CHM",
    "PHY",
  ]);
  const [targetScore, setTargetScore] = useState(260);
  const [dailyMinutes, setDailyMinutes] = useState(30);

  const selectedSubjects: SubjectCode[] = useMemo(
    () => ["ENG", ...electives],
    [electives],
  );

  const baselinePrediction = useMemo(() => {
    const map = new Map<SubjectCode, SubtopicMeta[]>();
    for (const s of selectedSubjects) {
      map.set(s, [
        { id: `${s}.BASE.CORE`, subject: s, jamb_weight: 1, prereqs: [] },
      ]);
    }
    return predictUtmeScore(
      selectedSubjects,
      map,
      new Map(),
      [],
      targetScore,
      Date.now(),
    );
  }, [selectedSubjects, targetScore]);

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

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-slate-900">
      <header className="sticky top-0 z-10 border-b border-stone-200/90 bg-[#FAF9F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <KlevaLogo />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-900/15 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            UTME 2027 Free Access
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-7">
        <section className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-700">
            Personal Exam Diagnosis
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Kleva knows what you don&apos;t know, and fixes it.
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Choose your 4 UTME subjects and daily study window. Start your adaptive diagnostic
            without creating an account first.
          </p>
        </section>

        <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-800" />
              <span>Select 4 UTME Subjects</span>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {selectedSubjects.length} of 4 chosen
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-xl border-2 border-emerald-800 bg-emerald-950 px-3.5 py-3 text-white">
              <div>
                <p className="text-sm font-bold">Use of English</p>
                <p className="text-[11px] text-emerald-200">Compulsory, 60 questions</p>
              </div>
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-emerald-950">
                <Lock className="h-3.5 w-3.5" />
              </span>
            </div>

            {ELECTIVE_SUBJECTS.map((sub) => {
              const active = electives.includes(sub.code);
              return (
                <button
                  key={sub.code}
                  type="button"
                  onClick={() => toggleElective(sub.code)}
                  className={`flex min-h-[56px] items-center justify-between rounded-xl border-2 px-3.5 py-3 text-left transition ${
                    active
                      ? "border-emerald-800 bg-emerald-50/70 text-emerald-950"
                      : "border-stone-200 bg-white text-slate-700 hover:border-stone-300"
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">{sub.label}</p>
                    <p className="text-[11px] text-slate-500">{sub.questions} questions</p>
                  </div>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full border transition ${
                      active
                        ? "border-emerald-800 bg-emerald-800 text-white"
                        : "border-stone-300 bg-stone-50 text-transparent"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-4 border-t border-stone-100 pt-4 sm:grid-cols-2">
            <label className="block space-y-2">
              <span className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-emerald-800" />
                  Target UTME Score
                </span>
                <span className="rounded-md bg-stone-100 px-2 py-0.5 font-bold text-slate-900">
                  {targetScore} / 400
                </span>
              </span>
              <input
                type="range"
                min={180}
                max={360}
                step={10}
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
                className="w-full accent-emerald-800"
              />
            </label>

            <label className="block space-y-2">
              <span className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-emerald-800" />
                  Daily Study Time
                </span>
                <span className="rounded-md bg-stone-100 px-2 py-0.5 font-bold text-slate-900">
                  {dailyMinutes} min
                </span>
              </span>
              <input
                type="range"
                min={15}
                max={90}
                step={15}
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full accent-emerald-800"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Compass className="h-4 w-4 text-amber-600" />
              <span>Your Starting Baseline</span>
            </div>
            <span className="text-xs font-medium text-slate-500">Offline engine active</span>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-[#FAF9F5] p-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Initial range before diagnostic
              </p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
                {baselinePrediction.total_low} to {baselinePrediction.total_high}
                <span className="ml-1 text-xs font-semibold text-slate-500">/ 400</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-500">Goal</p>
              <span className="inline-block rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                {targetScore}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-stone-100 bg-stone-50/70 p-3.5 text-xs text-slate-700">
            <p className="mb-1 font-semibold text-slate-500">Sample worked math formatting:</p>
            <MathText text="If $x^2 - 5x + 6 = 0$, then $x = \frac{5 \pm \sqrt{25 - 24}}{2}$ gives $x \in \{2, 3\}$." />
          </div>

          <button
            type="button"
            disabled={electives.length !== 3}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <span>
              {electives.length === 3
                ? "Diagnostic Flow Coming Next"
                : `Choose ${3 - electives.length} more subject(s)`}
            </span>
            {electives.length === 3 && <ArrowRight className="h-4 w-4 text-amber-300" />}
          </button>
        </section>
      </main>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<OnboardingShell />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
