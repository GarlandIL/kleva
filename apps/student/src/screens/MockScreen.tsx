import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calculator,
  CheckCircle2,
  Clock,
  Flag,
  Grid2x2,
  Play,
  X,
} from "lucide-react";
import type { Item, OptionKey, SubjectCode } from "@kleva/content-schema";
import { AppShell } from "../components/AppShell";
import { MathText } from "../components/MathText";
import { useKlevaStore } from "../store/useKlevaStore";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

function formatTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

function evaluateExpression(expr: string): number | null {
  const tokens = expr.match(/\d+(?:\.\d+)?|[+\-*/]/g);
  if (!tokens || tokens.join("") !== expr.replace(/\s+/g, "")) return null;

  const values: number[] = [];
  const ops: string[] = [];
  const precedence: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2 };

  const applyOp = (): boolean => {
    const op = ops.pop();
    const b = values.pop();
    const a = values.pop();
    if (!op || a === undefined || b === undefined) return false;
    if (op === "+") values.push(a + b);
    else if (op === "-") values.push(a - b);
    else if (op === "*") values.push(a * b);
    else if (op === "/") {
      if (b === 0) return false;
      values.push(a / b);
    }
    return true;
  };

  for (const tok of tokens) {
    if (tok in precedence) {
      while (ops.length > 0 && (precedence[ops[ops.length - 1]!] ?? 0) >= precedence[tok]!) {
        if (!applyOp()) return null;
      }
      ops.push(tok);
    } else {
      const num = Number(tok);
      if (!Number.isFinite(num)) return null;
      values.push(num);
    }
  }

  while (ops.length > 0) {
    if (!applyOp()) return null;
  }

  return values.length === 1 ? values[0]! : null;
}

function CbtCalculator({ onClose }: { onClose: () => void }) {
  const [display, setDisplay] = useState("0");

  function press(char: string) {
    if (char === "C") {
      setDisplay("0");
      return;
    }
    if (char === "=") {
      const val = evaluateExpression(display);
      setDisplay(
        val !== null && Number.isFinite(val)
          ? String(Math.round(val * 10000) / 10000)
          : "Error",
      );
      return;
    }
    setDisplay((prev) => (prev === "0" || prev === "Error" ? char : prev + char));
  }

  const keys = ["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "0", ".", "C", "+"];

  return (
    <div
      role="dialog"
      aria-label="CBT Calculator"
      className="fixed bottom-4 right-4 z-40 w-64 rounded-xl border border-[#DDD9CE] bg-white p-3 shadow-lg"
    >
      <div className="flex items-center justify-between pb-2">
        <span className="text-xs font-bold text-[#111827]">CBT Calculator</span>
        <button
          type="button"
          aria-label="Close calculator"
          onClick={onClose}
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-[#4B5563] hover:bg-[#ECEAE3]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mb-2 rounded-lg bg-[#F6F5F0] px-3 py-2 text-right font-mono text-lg font-bold tabular-nums text-[#111827]">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            className="min-h-10 cursor-pointer rounded-md border border-[#DDD9CE] bg-[#FAF9F5] text-sm font-semibold text-[#111827] hover:bg-[#ECEAE3]"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={() => press("=")}
          className="col-span-4 min-h-10 cursor-pointer rounded-md bg-[#064E3B] text-sm font-bold text-white hover:bg-[#043B2D]"
        >
          =
        </button>
      </div>
    </div>
  );
}

export function MockScreen() {
  const {
    selectedSubjects,
    packs,
    mockAttempts,
    recordResponse,
    recordMockAttempt,
  } = useKlevaStore();

  const [inExam, setInExam] = useState(false);
  const [activeSubject, setActiveSubject] = useState<SubjectCode>(
    selectedSubjects[0] ?? "ENG",
  );
  const [subjectIndex, setSubjectIndex] = useState<Record<SubjectCode, number>>({
    ENG: 0,
    MTH: 0,
    BIO: 0,
    CHM: 0,
    PHY: 0,
  });
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [showCalc, setShowCalc] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [lastResult, setLastResult] = useState<{
    total: number;
    bySubject: Partial<Record<SubjectCode, number>>;
  } | null>(null);

  const sessionIdRef = useRef<string>("");

  const examItemsBySubject = useMemo(() => {
    const map: Partial<Record<SubjectCode, Item[]>> = {};
    for (const s of selectedSubjects) {
      map[s] = packs[s].items;
    }
    return map;
  }, [selectedSubjects, packs]);

  const allExamItems = useMemo(
    () => selectedSubjects.flatMap((s) => examItemsBySubject[s] ?? []),
    [selectedSubjects, examItemsBySubject],
  );

  function startMock() {
    setAnswers({});
    setFlagged({});
    setSubjectIndex({ ENG: 0, MTH: 0, BIO: 0, CHM: 0, PHY: 0 });
    setActiveSubject(selectedSubjects[0] ?? "ENG");
    setSecondsLeft(Math.max(300, allExamItems.length * 45));
    setLastResult(null);
    setConfirmSubmit(false);
    sessionIdRef.current = `mock-${Date.now()}`;
    setInExam(true);
  }

  async function finalizeExam() {
    setInExam(false);
    setConfirmSubmit(false);
    setShowCalc(false);
    setShowPalette(false);

    const bySubject: Partial<Record<SubjectCode, number>> = {};
    let totalScore = 0;

    for (const s of selectedSubjects) {
      const items = examItemsBySubject[s] ?? [];
      let right = 0;
      for (const item of items) {
        const picked = answers[item.id] ?? null;
        const ok = picked === item.answer;
        if (ok) right += 1;
        await recordResponse({
          item,
          choice: picked,
          correct: ok,
          idk: picked === null,
          timeMs: 35_000,
          context: "mock",
          sessionId: sessionIdRef.current,
        });
      }
      const scaled = items.length > 0 ? Math.round((right / items.length) * 100) : 0;
      bySubject[s] = scaled;
      totalScore += scaled;
    }

    recordMockAttempt({
      submitted_at: new Date().toISOString(),
      total_score: totalScore,
      subject_scores: bySubject,
    });
    setLastResult({ total: totalScore, bySubject });
  }

  useEffect(() => {
    if (!inExam) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void finalizeExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  });

  const currentItems = examItemsBySubject[activeSubject] ?? [];
  const currentPos = subjectIndex[activeSubject] ?? 0;
  const currentItem = currentItems[currentPos];

  useEffect(() => {
    if (!inExam || !currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      const key = e.key.toUpperCase();
      if (key === "A" || key === "B" || key === "C" || key === "D") {
        setAnswers((prev) => ({ ...prev, [currentItem!.id]: key as OptionKey }));
      } else if (key === "N") {
        setSubjectIndex((prev) => ({
          ...prev,
          [activeSubject]: Math.min(currentItems.length - 1, currentPos + 1),
        }));
      } else if (key === "P") {
        setSubjectIndex((prev) => ({
          ...prev,
          [activeSubject]: Math.max(0, currentPos - 1),
        }));
      } else if (key === "F") {
        setFlagged((prev) => ({ ...prev, [currentItem!.id]: !prev[currentItem!.id] }));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (inExam && currentItem) {
    const unansweredCount = allExamItems.filter((i) => !answers[i.id]).length;
    const passage = currentItem.passage_id
      ? packs[activeSubject].passages.find((p) => p.id === currentItem.passage_id)
      : undefined;

    return (
      <AppShell hideNav>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD9CE] pb-3">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Exam subjects">
              {selectedSubjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  role="tab"
                  aria-selected={activeSubject === subj}
                  onClick={() => setActiveSubject(subj)}
                  className={`min-h-10 cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                    activeSubject === subj
                      ? "bg-[#064E3B] text-white"
                      : "border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-white px-3 font-mono text-xs font-bold tabular-nums text-[#111827]">
                <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                {formatTime(secondsLeft)}
              </span>

              <button
                type="button"
                aria-label="Toggle calculator"
                onClick={() => setShowCalc((v) => !v)}
                className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Toggle question grid"
                onClick={() => setShowPalette((v) => !v)}
                className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3] lg:hidden"
              >
                <Grid2x2 className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="min-h-10 cursor-pointer rounded-lg bg-[#D97706] px-3.5 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                Submit
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {passage && (
                <div className="rounded-xl border border-[#DDD9CE] bg-white p-4 text-sm leading-relaxed">
                  <p className="mb-1 text-xs font-bold text-[#064E3B]">
                    {passage.title ?? "Passage"}
                  </p>
                  <p>{passage.text}</p>
                </div>
              )}

              <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#4B5563]">
                  <span className="font-bold text-[#111827] tabular-nums">
                    {activeSubject} Question {currentPos + 1} of {currentItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((prev) => ({
                        ...prev,
                        [currentItem.id]: !prev[currentItem.id],
                      }))
                    }
                    className={`inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                      flagged[currentItem.id]
                        ? "bg-amber-100 text-[#B45309]"
                        : "text-[#4B5563] hover:bg-[#ECEAE3]"
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{flagged[currentItem.id] ? "Flagged" : "Flag"}</span>
                  </button>
                </div>

                <p className="text-base leading-relaxed font-medium text-[#111827]">
                  <MathText text={currentItem.stem} />
                </p>
              </div>

              <div className="space-y-2">
                {OPTION_KEYS.map((key) => {
                  const chosen = answers[currentItem.id] === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentItem.id]: key }))
                      }
                      className={`flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                        chosen
                          ? "border-[#064E3B] bg-[#064E3B] text-white"
                          : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/50"
                      }`}
                    >
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                          chosen
                            ? "bg-amber-400 text-[#111827]"
                            : "bg-[#ECEAE3] text-[#111827]"
                        }`}
                      >
                        {key}
                      </span>
                      <span className="text-sm">
                        <MathText text={currentItem.options[key]} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={currentPos === 0}
                  onClick={() =>
                    setSubjectIndex((prev) => ({
                      ...prev,
                      [activeSubject]: Math.max(0, currentPos - 1),
                    }))
                  }
                  className="min-h-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#111827] disabled:opacity-40"
                >
                  Previous (P)
                </button>
                <button
                  type="button"
                  disabled={currentPos >= currentItems.length - 1}
                  onClick={() =>
                    setSubjectIndex((prev) => ({
                      ...prev,
                      [activeSubject]: Math.min(currentItems.length - 1, currentPos + 1),
                    }))
                  }
                  className="min-h-11 cursor-pointer rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Next (N)
                </button>
              </div>
            </div>

            <aside
              className={`${
                showPalette ? "block" : "hidden"
              } rounded-xl border border-[#DDD9CE] bg-white p-4 lg:col-span-4 lg:block`}
            >
              <p className="mb-3 text-xs font-bold text-[#111827]">
                {activeSubject} Question Grid
              </p>
              <div className="grid grid-cols-5 gap-2">
                {currentItems.map((item, idx) => {
                  const isAnswered = Boolean(answers[item.id]);
                  const isFlagged = Boolean(flagged[item.id]);
                  const isCurrent = idx === currentPos;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSubjectIndex((prev) => ({ ...prev, [activeSubject]: idx }));
                        setShowPalette(false);
                      }}
                      className={`min-h-10 cursor-pointer rounded-md border text-xs font-bold tabular-nums ${
                        isCurrent
                          ? "border-[#111827] ring-2 ring-[#064E3B]"
                          : "border-[#DDD9CE]"
                      } ${
                        isFlagged
                          ? "bg-amber-100 text-[#B45309]"
                          : isAnswered
                            ? "bg-[#064E3B] text-white"
                            : "bg-[#FAF9F5] text-[#111827]"
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-[11px] text-[#4B5563]">
                Desktop keys: A to D select, N next, P previous, F flag.
              </p>
            </aside>
          </div>
        </div>

        {showCalc && <CbtCalculator onClose={() => setShowCalc(false)} />}

        {confirmSubmit && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          >
            <div className="w-full max-w-sm space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
              <h2 className="text-lg font-bold text-[#111827]">Submit CBT Mock?</h2>
              <p className="text-sm text-[#4B5563] tabular-nums">
                {unansweredCount === 0
                  ? "All questions answered. Ready to grade."
                  : `You still have ${unansweredCount} unanswered question(s).`}
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(false)}
                  className="min-h-11 cursor-pointer rounded-lg border border-[#DDD9CE] px-4 text-xs font-semibold text-[#111827]"
                >
                  Keep working
                </button>
                <button
                  type="button"
                  onClick={() => void finalizeExam()}
                  className="min-h-11 cursor-pointer rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white"
                >
                  Submit exam
                </button>
              </div>
            </div>
          </div>
        )}
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-[#DDD9CE] pb-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            CBT Mock Exam
          </h1>
          <p className="text-sm leading-relaxed text-[#4B5563]">
            Practise the real JAMB computer-based test rhythm: switch subjects freely, flag
            tricky questions, use the built-in calculator, and beat the clock.
          </p>
        </div>

        {lastResult && (
          <section className="space-y-3 rounded-xl border border-[#047857] bg-white p-5">
            <div className="flex items-center gap-2 text-[#047857]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-base font-bold">Latest Mock Score</h2>
            </div>
            <p className="font-display text-3xl font-extrabold text-[#111827] tabular-nums">
              {lastResult.total} / 400
            </p>
            <div className="grid grid-cols-2 gap-3 border-t border-[#ECEAE3] pt-3 sm:grid-cols-4">
              {selectedSubjects.map((s) => (
                <div key={s}>
                  <p className="text-xs text-[#4B5563]">{s}</p>
                  <p className="text-sm font-bold text-[#111827] tabular-nums">
                    {lastResult.bySubject[s] ?? 0} / 100
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-xl border border-[#DDD9CE] bg-white p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">
              4-Subject Timed Starter Mock
            </h2>
            <p className="text-xs text-[#4B5563] tabular-nums">
              {allExamItems.length} questions across {selectedSubjects.join(", ")} (
              {Math.round(Math.max(300, allExamItems.length * 45) / 60)} minutes)
            </p>
          </div>
          <button
            type="button"
            onClick={startMock}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
          >
            <Play className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>Start Timed CBT Mock</span>
          </button>
        </section>

        {mockAttempts.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#111827]">Previous attempts</h2>
            <div className="divide-y divide-[#DDD9CE] rounded-xl border border-[#DDD9CE] bg-white">
              {mockAttempts.map((attempt, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between px-4 py-3 text-sm tabular-nums"
                >
                  <span className="text-xs text-[#4B5563]">
                    {new Intl.DateTimeFormat("en-NG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(attempt.submitted_at))}
                  </span>
                  <span className="font-bold text-[#111827]">
                    {attempt.total_score} / 400
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
