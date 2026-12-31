import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Pause,
} from "lucide-react";
import type { Item, OptionKey, SubjectCode } from "@kleva/content-schema";
import {
  createDiagnosticSession,
  recordDiagnosticAnswer,
  selectNextDiagnosticItem,
  type DiagnosticSession,
  type ItemMeta,
} from "@kleva/engine";
import { AppShell } from "../components/AppShell";
import { MathText } from "../components/MathText";
import { SUBJECT_NAME_MAP } from "../data/catalog";
import { useKlevaStore } from "../store/useKlevaStore";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

function formatMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function DiagnosticScreen() {
  const navigate = useNavigate();
  const {
    selectedSubjects,
    packs,
    responses,
    diagnosedSubjects,
    recordResponse,
    markSubjectDiagnosed,
    getWeaknesses,
  } = useKlevaStore();

  const [activeSubject, setActiveSubject] = useState<SubjectCode | null>(null);
  const [session, setSession] = useState<DiagnosticSession | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<OptionKey | null>(null);
  const [showPassage, setShowPassage] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const sessionIdRef = useRef<string>("diag-session");
  const questionStartRef = useRef<number>(Date.now());

  const subjectItems = useMemo(() => {
    if (!activeSubject) return [];
    return packs[activeSubject].items;
  }, [activeSubject, packs]);

  const itemMetaList = useMemo<ItemMeta[]>(
    () =>
      subjectItems.map((item) => ({
        id: item.id,
        subtopic_id: item.subtopic_id,
        difficulty: item.difficulty,
        b: item.b,
        avg_time_s: item.avg_time_s,
        pool: item.pool,
      })),
    [subjectItems],
  );

  const currentItem: Item | null = useMemo(() => {
    if (!session) return null;
    const nextMeta = selectNextDiagnosticItem(session, itemMetaList);
    if (!nextMeta) return null;
    return subjectItems.find((i) => i.id === nextMeta.id) ?? null;
  }, [session, itemMetaList, subjectItems]);

  const currentPassage = useMemo(() => {
    if (!activeSubject || !currentItem?.passage_id) return null;
    return (
      packs[activeSubject].passages.find((p) => p.id === currentItem.passage_id) ??
      null
    );
  }, [activeSubject, currentItem, packs]);

  useEffect(() => {
    if (!activeSubject || !session || !currentItem) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSubject, session, currentItem]);

  function startDiagnostic(subject: SubjectCode) {
    const pack = packs[subject];
    const subtopics = pack.subtopics.map((s) => ({
      id: s.id,
      subject,
      topic_id: s.topic_id,
      name: s.name,
      jamb_weight: s.jamb_weight,
      prereqs: s.prereqs,
    }));
    const newSession = createDiagnosticSession(
      subject,
      subtopics,
      Math.min(25, pack.items.length),
    );
    sessionIdRef.current = `diag-${subject}-${Date.now()}`;
    questionStartRef.current = Date.now();
    setElapsedSec(0);
    setSelectedChoice(null);
    setActiveSubject(subject);
    setSession(newSession);
  }

  async function submitDiagnosticStep(idk: boolean) {
    if (!session || !currentItem || !activeSubject) return;
    if (!idk && !selectedChoice) return;

    const elapsedMs = Date.now() - questionStartRef.current;
    const choice = idk ? null : selectedChoice;
    const correct = !idk && choice === currentItem.answer;

    await recordResponse({
      item: currentItem,
      choice,
      correct,
      idk,
      timeMs: elapsedMs,
      context: "diagnostic",
      sessionId: sessionIdRef.current,
    });

    const itemMeta: ItemMeta = {
      id: currentItem.id,
      subtopic_id: currentItem.subtopic_id,
      difficulty: currentItem.difficulty,
      b: currentItem.b,
      avg_time_s: currentItem.avg_time_s,
      pool: currentItem.pool,
    };

    const nextSession = recordDiagnosticAnswer(session, itemMeta, correct, idk);
    const hasMore = selectNextDiagnosticItem(nextSession, itemMetaList) !== null;

    setSelectedChoice(null);
    questionStartRef.current = Date.now();

    if (!hasMore || nextSession.finished) {
      markSubjectDiagnosed(activeSubject);
      setSession(null);
      setActiveSubject(null);
      navigate("/progress");
      return;
    }

    setSession(nextSession);
  }

  useEffect(() => {
    if (!currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toUpperCase();
      if (key === "A" || key === "B" || key === "C" || key === "D") {
        setSelectedChoice(key as OptionKey);
      } else if (key === "1" || key === "2" || key === "3" || key === "4") {
        setSelectedChoice(OPTION_KEYS[Number(key) - 1]!);
      } else if (e.key === "Enter" && selectedChoice) {
        void submitDiagnosticStep(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (activeSubject && session && currentItem) {
    const answeredCount = session.answeredItemIds.length;
    const estTotal = Math.max(answeredCount + 1, session.maxItems);
    const progressPct = Math.min(100, Math.round(((answeredCount + 1) / estTotal) * 100));

    return (
      <AppShell hideNav>
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="space-y-3 pb-2">
            <div className="flex items-center justify-between gap-4">
              <h1 className="text-lg font-extrabold text-[#111827]">
                {SUBJECT_NAME_MAP[activeSubject]} Checkup
              </h1>
              <button
                type="button"
                onClick={() => {
                  setSession(null);
                  setActiveSubject(null);
                }}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DDD9CE] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#ECEAE3]"
              >
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pause</span>
              </button>
            </div>

            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[#ECEAE3]"
              role="progressbar"
              aria-label="Diagnostic progress"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[#064E3B] transition-transform duration-200"
                style={{ transform: `scaleX(${Math.max(0.06, progressPct / 100)})` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-medium text-[#4B5563] tabular-nums">
              <span>
                Question {answeredCount + 1} of ~{estTotal}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {formatMMSS(elapsedSec)}
              </span>
            </div>
          </div>

          <div className={currentPassage ? "grid gap-6 lg:grid-cols-12" : "mx-auto max-w-2xl"}>
            {currentPassage && (
              <aside className="rounded-xl border border-[#DDD9CE] bg-white p-4 lg:col-span-5">
                <div className="flex items-center justify-between pb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E3B]">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {currentPassage.title ?? "Reading Passage"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowPassage((v) => !v)}
                    className="text-xs font-medium text-[#4B5563] underline lg:hidden"
                  >
                    {showPassage ? "Hide" : "Show"}
                  </button>
                </div>
                {showPassage && (
                  <p className="text-sm leading-relaxed text-[#111827]">
                    {currentPassage.text}
                  </p>
                )}
              </aside>
            )}

            <div className={currentPassage ? "space-y-5 lg:col-span-7" : "space-y-5"}>
              <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 sm:p-6">
                <p className="text-base leading-relaxed font-medium text-[#111827] sm:text-lg">
                  <MathText text={currentItem.stem} />
                </p>
              </div>

              <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                {OPTION_KEYS.map((key) => {
                  const chosen = selectedChoice === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      onClick={() => setSelectedChoice(key)}
                      className={`flex min-h-14 w-full cursor-pointer items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] ${
                        chosen
                          ? "border-[#064E3B] bg-[#EDF5F2] text-[#111827]"
                          : "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/50"
                      }`}
                    >
                      <span
                        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                          chosen
                            ? "border-[#064E3B] bg-[#064E3B] text-white"
                            : "border-[#DDD9CE] bg-[#F6F5F0] text-[#4B5563]"
                        }`}
                      >
                        {key}
                      </span>
                      <span className="text-sm leading-relaxed font-medium sm:text-base">
                        <MathText text={currentItem.options[key]} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => void submitDiagnosticStep(true)}
                  className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#ECEAE3] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
                >
                  <HelpCircle className="h-4 w-4" aria-hidden="true" />
                  <span>I haven&apos;t learned this yet</span>
                </button>

                <button
                  type="button"
                  disabled={!selectedChoice}
                  onClick={() => void submitDiagnosticStep(false)}
                  className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] disabled:cursor-not-allowed disabled:bg-stone-300"
                >
                  <span>Next question</span>
                  <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="space-y-2 border-b border-[#DDD9CE] pb-5">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
            Adaptive Subject Checkup
          </h1>
          <p className="text-sm leading-relaxed text-[#4B5563]">
            Pinpoints your exact weak topics across your 4 UTME subjects. Tap &ldquo;I
            haven&apos;t learned this yet&rdquo; instead of guessing so your report stays honest.
          </p>
        </div>

        <div className="divide-y divide-[#DDD9CE] rounded-xl border border-[#DDD9CE] bg-white">
          {selectedSubjects.map((subject) => {
            const done = diagnosedSubjects.includes(subject);
            const itemCount = packs[subject].items.length;
            return (
              <div
                key={subject}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#111827]">
                      {SUBJECT_NAME_MAP[subject]}
                    </h2>
                    {done && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#047857]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Checked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#4B5563] tabular-nums">
                    {packs[subject].subtopics.length} syllabus topics, {itemCount} bank items
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => startDiagnostic(subject)}
                  className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors ${
                    done
                      ? "border border-[#DDD9CE] bg-[#FAF9F5] text-[#111827] hover:bg-[#ECEAE3]"
                      : "bg-[#064E3B] text-white hover:bg-[#043B2D]"
                  }`}
                >
                  <span>{done ? "Retake checkup" : "Start checkup"}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        {diagnosedSubjects.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DDD9CE] bg-white px-5 py-4">
              <p className="text-sm font-medium text-[#111827]">
                Weakness Report ready for {diagnosedSubjects.length} subject(s).
              </p>
              <Link
                to="/progress"
                className="text-sm font-semibold text-[#064E3B] underline-offset-4 hover:underline"
              >
                View report
              </Link>
            </div>

            {(() => {
              const idkIds = new Set(responses.filter((r) => r.idk).map((r) => r.subtopic_id));
              const toLearn = getWeaknesses().filter((w) => idkIds.has(w.subtopic_id));
              if (toLearn.length === 0) return null;
              return (
                <div className="space-y-2.5 rounded-xl border border-[#DDD9CE] bg-white p-5">
                  <p className="text-xs font-bold text-[#111827]">
                    Topics you marked to learn first
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {toLearn.slice(0, 6).map((w) => (
                      <Link
                        key={w.subtopic_id}
                        to={`/learn/${encodeURIComponent(w.subtopic_id)}`}
                        className="inline-flex min-h-11 items-center rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-3 text-xs font-semibold text-[#064E3B] hover:border-[#064E3B]"
                      >
                        {w.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </AppShell>
  );
}
