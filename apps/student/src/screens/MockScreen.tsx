import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Flag,
  Grid2x2,
  Keyboard,
  Play,
  X,
} from "lucide-react";
import type { Item, OptionKey, SubjectCode } from "@kleva/content-schema";
import { AppShell } from "../components/AppShell";
import { MathText } from "../components/MathText";
import { SUBJECT_NAME_MAP, getSubtopicMetaList } from "../data/catalog";
import { useKlevaStore } from "../store/useKlevaStore";

type MockPreset = "sprint" | "full";

interface MockAutopsy {
  preset: MockPreset;
  total: number;
  bySubject: Partial<Record<SubjectCode, number>>;
  minutesBySubject: Partial<Record<SubjectCode, number>>;
  rushedErrors: number;
  timeSinks: number;
  missedTopics: { subtopicId: string; name: string; misses: number }[];
}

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
          className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md text-[#4B5563] hover:bg-[#ECEAE3]"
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
            className="min-h-11 cursor-pointer rounded-md border border-[#DDD9CE] bg-[#FAF9F5] text-sm font-semibold text-[#111827] hover:bg-[#ECEAE3]"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={() => press("=")}
          className="col-span-4 min-h-11 cursor-pointer rounded-md bg-[#064E3B] text-sm font-bold text-white hover:bg-[#043B2D]"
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
    getShuffledItemsForSubject,
    recordResponse,
    recordMockAttempt,
  } = useKlevaStore();

  const [inExam, setInExam] = useState(false);
  const [activeSubject, setActiveSubject] = useState<SubjectCode>(
    selectedSubjects[0] ?? "ENG",
  );
  const [examItemsBySubject, setExamItemsBySubject] = useState<
    Partial<Record<SubjectCode, Item[]>>
  >({});
  const [subjectIndex, setSubjectIndex] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [timeSpentMs, setTimeSpentMs] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(900);
  const [showCalc, setShowCalc] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [lastResult, setLastResult] = useState<MockAutopsy | null>(null);

  const sessionIdRef = useRef<string>("");
  const itemEnteredAtRef = useRef<number>(Date.now());

  const allExamItems = useMemo(
    () => selectedSubjects.flatMap((s) => examItemsBySubject[s] ?? []),
    [selectedSubjects, examItemsBySubject],
  );

  function captureCurrentItemTime(itemId?: string) {
    if (!itemId) return;
    const elapsed = Date.now() - itemEnteredAtRef.current;
    setTimeSpentMs((prev) => ({
      ...prev,
      [itemId]: (prev[itemId] ?? 0) + Math.max(0, elapsed),
    }));
    itemEnteredAtRef.current = Date.now();
  }

  function startMock(preset: MockPreset = "sprint") {
    const seed = Date.now();
    const drafted: Partial<Record<SubjectCode, Item[]>> = {};
    let totalQuestions = 0;

    selectedSubjects.forEach((subj, idx) => {
      const targetCount =
        preset === "sprint" ? 5 : subj === "ENG" ? 40 : 25;
      const picked = getShuffledItemsForSubject(subj, targetCount, seed + idx * 17);
      drafted[subj] = picked;
      totalQuestions += picked.length;
    });

    setExamItemsBySubject(drafted);
    setAnswers({});
    setFlagged({});
    setTimeSpentMs({});
    setSubjectIndex({});
    setActiveSubject(selectedSubjects[0] ?? "ENG");
    setSecondsLeft(Math.max(300, totalQuestions * 40)); // 40s/question authentic JAMB pace
    setLastResult(null);
    setConfirmSubmit(false);
    sessionIdRef.current = `mock-${preset}-${seed}`;
    itemEnteredAtRef.current = Date.now();
    setInExam(true);
  }

  async function finalizeExam() {
    captureCurrentItemTime(currentItem?.id);
    setInExam(false);
    setConfirmSubmit(false);
    setShowCalc(false);
    setShowPalette(false);

    const bySubject: Partial<Record<SubjectCode, number>> = {};
    const minutesBySubject: Partial<Record<SubjectCode, number>> = {};
    const subtopicNameById = new Map(
      getSubtopicMetaList(selectedSubjects).map((m) => [m.id, m.name]),
    );
    const missesByTopic = new Map<string, number>();
    let totalScore = 0;
    let rushedErrors = 0;
    let timeSinks = 0;

    for (const s of selectedSubjects) {
      const items = examItemsBySubject[s] ?? [];
      let right = 0;
      let subjMs = 0;
      for (const item of items) {
        const picked = answers[item.id] ?? null;
        const ok = picked === item.answer;
        const ms = timeSpentMs[item.id] ?? 35_000;
        subjMs += ms;
        if (ok) {
          right += 1;
        } else {
          if (picked !== null && ms < 12_000) rushedErrors += 1;
          missesByTopic.set(
            item.subtopic_id,
            (missesByTopic.get(item.subtopic_id) ?? 0) + 1,
          );
        }
        if (ms > 65_000) timeSinks += 1;

        await recordResponse({
          item,
          choice: picked,
          correct: ok,
          idk: picked === null,
          timeMs: ms,
          context: "mock",
          sessionId: sessionIdRef.current,
        });
      }
      const scaled = items.length > 0 ? Math.round((right / items.length) * 100) : 0;
      bySubject[s] = scaled;
      minutesBySubject[s] = Math.max(1, Math.round(subjMs / 60_000));
      totalScore += scaled;
    }

    const missedTopics = Array.from(missesByTopic.entries())
      .map(([subtopicId, misses]) => ({
        subtopicId,
        name: subtopicNameById.get(subtopicId) ?? subtopicId,
        misses,
      }))
      .sort((a, b) => b.misses - a.misses)
      .slice(0, 4);

    recordMockAttempt({
      submitted_at: new Date().toISOString(),
      total_score: totalScore,
      subject_scores: bySubject,
    });
    setLastResult({
      preset: sessionIdRef.current.includes("-full-") ? "full" : "sprint",
      total: totalScore,
      bySubject,
      minutesBySubject,
      rushedErrors,
      timeSinks,
      missedTopics,
    });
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

  function jumpTo(subj: SubjectCode, pos: number) {
    captureCurrentItemTime(currentItem?.id);
    setActiveSubject(subj);
    setSubjectIndex((prev) => ({ ...prev, [subj]: pos }));
  }

  useEffect(() => {
    if (!inExam || !currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement) return;
      const key = e.key.toUpperCase();
      if (key === "A" || key === "B" || key === "C" || key === "D") {
        setAnswers((prev) => ({ ...prev, [currentItem!.id]: key as OptionKey }));
      } else if (key === "N") {
        jumpTo(activeSubject, Math.min(currentItems.length - 1, currentPos + 1));
      } else if (key === "P") {
        jumpTo(activeSubject, Math.max(0, currentPos - 1));
      } else if (key === "R" || key === "F") {
        setFlagged((prev) => ({ ...prev, [currentItem!.id]: !prev[currentItem!.id] }));
      } else if (key === "S") {
        setConfirmSubmit(true);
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
        <div className="max-w-full space-y-4 overflow-x-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD9CE] pb-3">
            <div className="flex min-w-0 flex-wrap gap-1.5" role="tablist" aria-label="Exam subjects">
              {selectedSubjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  role="tab"
                  aria-selected={activeSubject === subj}
                  onClick={() => jumpTo(subj, subjectIndex[subj] ?? 0)}
                  className={`min-h-11 cursor-pointer rounded-lg px-3 text-xs font-bold transition-colors ${
                    activeSubject === subj
                      ? "bg-[#064E3B] text-white"
                      : "border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-white px-3 font-mono text-xs font-bold tabular-nums text-[#111827]">
                <Clock className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                {formatTime(secondsLeft)}
              </span>

              <button
                type="button"
                aria-label="Toggle calculator"
                onClick={() => setShowCalc((v) => !v)}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3]"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Toggle question grid"
                onClick={() => setShowPalette((v) => !v)}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg border border-[#DDD9CE] bg-white text-[#111827] hover:bg-[#ECEAE3] lg:hidden"
              >
                <Grid2x2 className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="min-h-11 cursor-pointer rounded-lg bg-[#D97706] px-3.5 text-xs font-bold text-white hover:bg-[#B45309]"
              >
                Submit (S)
              </button>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <div className="min-w-0 space-y-4 lg:col-span-8">
              {passage && (
                <div className="rounded-xl border border-[#DDD9CE] bg-white p-4 text-sm leading-relaxed">
                  <p className="mb-1 text-xs font-bold text-[#064E3B]">
                    {passage.title ?? "Passage"}
                  </p>
                  <p>{passage.text}</p>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-[#DDD9CE] bg-white p-5">
                <div className="flex items-center justify-between text-xs text-[#4B5563]">
                  <span className="font-bold text-[#111827] tabular-nums">
                    {SUBJECT_NAME_MAP[activeSubject]} Question {currentPos + 1} of{" "}
                    {currentItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((prev) => ({
                        ...prev,
                        [currentItem.id]: !prev[currentItem.id],
                      }))
                    }
                    className={`inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-3 text-xs font-semibold ${
                      flagged[currentItem.id]
                        ? "bg-amber-100 text-[#B45309]"
                        : "text-[#4B5563] hover:bg-[#ECEAE3]"
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{flagged[currentItem.id] ? "Flagged" : "Flag (R)"}</span>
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
                      className={`flex min-h-13 w-full cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-colors ${
                        chosen
                          ? "border-[#064E3B] bg-[#EDF5F2] text-[#111827]"
                          : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/50"
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          chosen
                            ? "border-[#064E3B] bg-[#064E3B] text-white"
                            : "border-[#DDD9CE] bg-[#F6F5F0] text-[#4B5563]"
                        }`}
                      >
                        {key}
                      </span>
                      <span className="text-sm font-medium">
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
                  onClick={() => jumpTo(activeSubject, Math.max(0, currentPos - 1))}
                  className="min-h-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#111827] disabled:opacity-40"
                >
                  Previous (P)
                </button>
                <button
                  type="button"
                  disabled={currentPos >= currentItems.length - 1}
                  onClick={() =>
                    jumpTo(
                      activeSubject,
                      Math.min(currentItems.length - 1, currentPos + 1),
                    )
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
                        jumpTo(activeSubject, idx);
                        setShowPalette(false);
                      }}
                      className={`min-h-11 cursor-pointer rounded-md border text-xs font-bold tabular-nums ${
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
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-[#F6F5F0] p-2.5 text-[11px] text-[#4B5563]">
                <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#064E3B]" aria-hidden="true" />
                <span>
                  8-key JAMB CBT mode: A-D answer, N next, P previous, R flag, S submit.
                </span>
              </div>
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
            Shuffled CBT Mock Exam
          </h1>
          <p className="text-sm leading-relaxed text-[#4B5563]">
            Draws unseen questions first and freshly shuffles every attempt so you do not keep
            seeing the same repeats. Practise JAMB&apos;s 8-key shortcuts (A, B, C, D, N, P, R, S)
            and 40s/question pace.
          </p>
        </div>

        {lastResult && (
          <section className="space-y-4 rounded-xl border border-[#047857] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#047857]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-base font-bold">Post-Mock Autopsy</h2>
              </div>
              <span className="rounded-md bg-[#E7F2EE] px-2.5 py-1 text-xs font-semibold text-[#064E3B]">
                {lastResult.preset === "sprint" ? "Sprint Mock" : "Full CBT Mock"}
              </span>
            </div>
            <p className="font-display text-3xl font-extrabold text-[#111827] tabular-nums">
              {lastResult.total} / 400
            </p>
            <div className="grid grid-cols-2 gap-3 border-t border-[#ECEAE3] pt-3 sm:grid-cols-4">
              {selectedSubjects.map((s) => (
                <div key={s}>
                  <p className="text-xs text-[#4B5563]">{SUBJECT_NAME_MAP[s]}</p>
                  <p className="text-sm font-bold text-[#111827] tabular-nums">
                    {lastResult.bySubject[s] ?? 0} / 100
                  </p>
                  <p className="text-[11px] text-[#4B5563] tabular-nums">
                    ~{lastResult.minutesBySubject[s] ?? 1}m spent
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-2 border-t border-[#ECEAE3] pt-3 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-lg bg-[#FAF9F5] p-3">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                <span className="tabular-nums">
                  <strong>{lastResult.rushedErrors}</strong> rushed error(s) (&lt; 12s)
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-[#FAF9F5] p-3">
                <Clock className="h-4 w-4 shrink-0 text-[#064E3B]" aria-hidden="true" />
                <span className="tabular-nums">
                  <strong>{lastResult.timeSinks}</strong> question(s) took over 65s
                </span>
              </div>
            </div>

            {lastResult.missedTopics.length > 0 && (
              <div className="space-y-2 border-t border-[#ECEAE3] pt-3">
                <p className="text-xs font-bold text-[#111827]">
                  Topics that cost you marks (fix next):
                </p>
                <div className="space-y-2">
                  {lastResult.missedTopics.map((mt) => (
                    <Link
                      key={mt.subtopicId}
                      to={`/practice?subtopic=${encodeURIComponent(mt.subtopicId)}`}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-3 text-xs font-semibold text-[#111827] hover:border-[#064E3B]"
                    >
                      <span className="truncate">
                        {mt.name} ({mt.misses} missed)
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[#064E3B]"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111827]">
              Non-Repeating 4-Subject CBT Mock
            </h2>
            <p className="text-xs text-[#4B5563]">
              Subjects: {selectedSubjects.map((s) => SUBJECT_NAME_MAP[s]).join(", ")} (40s per
              question pace, built-in calculator, 8-key shortcuts)
            </p>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => startMock("sprint")}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
            >
              <Play className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Start Sprint Mock (~13 mins)</span>
            </button>
            <button
              type="button"
              onClick={() => startMock("full")}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#064E3B] bg-white px-5 text-sm font-semibold text-[#064E3B] hover:bg-[#EDF5F2]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Full CBT Simulation</span>
            </button>
          </div>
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
