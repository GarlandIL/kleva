import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flag,
  Lightbulb,
  XCircle,
  Zap,
} from "lucide-react";
import type { InteractiveLesson, Item, OptionKey } from "@kleva/content-schema";
import { selectShuffledPoolItems } from "@kleva/engine";
import { AppShell } from "../components/AppShell";
import { InteractiveLessonDeck } from "../components/InteractiveLessonDeck";
import { MasteryBadge } from "../components/MasteryBadge";
import { MathText } from "../components/MathText";
import {
  SUBJECT_NAME_MAP,
  getConceptPrimerForSubtopic,
  getSpeedTricksForSubject,
} from "../data/catalog";
import {
  generateDynamicAiLesson,
  getLocalInteractiveLesson,
} from "../lib/lessons";
import { useKlevaStore } from "../store/useKlevaStore";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export function PracticeScreen() {
  const [searchParams] = useSearchParams();
  const mode = searchParams.get("mode");
  const subtopicFilter = searchParams.get("subtopic");
  const sessionParam = searchParams.get("session");
  const learnParam = searchParams.get("learn") === "1";
  const inSession = Boolean(mode === "mission" || subtopicFilter || sessionParam === "free");

  const { selectedSubjects, getWeaknesses } = useKlevaStore();
  const [trickSubject, setTrickSubject] = useState(selectedSubjects[0] ?? "ENG");

  if (!inSession) {
    const weaknesses = getWeaknesses().slice(0, 4);
    const speedTricks = getSpeedTricksForSubject(trickSubject).slice(0, 8);

    return (
      <AppShell>
        <div className="min-w-0 max-w-full space-y-8 overflow-x-hidden">
          <section className="space-y-2 border-b border-[#DDD9CE] pb-5">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#111827]">
              Study &amp; UTME Speed Tricks
            </h1>
            <p className="text-sm text-[#4B5563]">
              Fix weak topics with concept refreshers or sharpen exam speed shortcuts.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Link
                to="/practice?mode=mission"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
              >
                <span>Resume Today&apos;s Mission</span>
                <ArrowRight className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              </Link>
              <Link
                to="/practice?session=free"
                className="inline-flex min-h-11 items-center rounded-lg border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#ECEAE3]"
              >
                Quick Shuffled Drill (10 Qs)
              </Link>
              <Link
                to="/diagnostic"
                className="inline-flex min-h-11 items-center rounded-lg border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#064E3B] hover:bg-[#ECEAE3]"
              >
                Subject Checkup
              </Link>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#111827]">
              Priority Topics to Teach &amp; Practise
            </h2>
            <div className="grid min-w-0 gap-2.5 sm:grid-cols-2">
              {weaknesses.map((w) => (
                <Link
                  key={w.subtopic_id}
                  to={`/practice?subtopic=${encodeURIComponent(w.subtopic_id)}`}
                  className="flex min-h-16 min-w-0 items-center justify-between gap-3 rounded-xl border border-[#DDD9CE] bg-white p-4 transition-colors hover:border-[#064E3B]"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-bold text-[#111827]">{w.name}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5563]">
                      <span>{SUBJECT_NAME_MAP[w.subject]}</span>
                      <MasteryBadge band={w.band} />
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#064E3B]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                <h2 className="text-base font-bold text-[#111827]">
                  UTME Speed Tricks Cheat Sheet
                </h2>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedSubjects.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTrickSubject(s)}
                    className={`min-h-11 min-w-11 cursor-pointer rounded-lg border px-3 text-xs font-semibold ${
                      trickSubject === s
                        ? "border-[#064E3B] bg-[#064E3B] text-white"
                        : "border-[#DDD9CE] bg-white text-[#111827]"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {speedTricks.length === 0 ? (
              <p className="rounded-xl border border-[#DDD9CE] bg-white p-4 text-xs text-[#4B5563]">
                Speed tricks for {SUBJECT_NAME_MAP[trickSubject]} appear inside worked
                explanations as you drill items.
              </p>
            ) : (
              <div className="space-y-2.5">
                {speedTricks.map((entry) => (
                  <div
                    key={entry.itemId}
                    className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4"
                  >
                    <p className="text-xs font-bold text-[#B45309]">
                      {entry.subtopicName}
                    </p>
                    <p className="text-xs leading-relaxed text-[#111827]">
                      <MathText text={entry.trick} />
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </AppShell>
    );
  }

  const sessionKey = `${mode ?? ""}-${subtopicFilter ?? ""}-${sessionParam ?? ""}-${learnParam ? "1" : "0"}`;
  return (
    <PracticeSessionView
      key={sessionKey}
      mode={mode}
      subtopicFilter={subtopicFilter}
      forceLearn={learnParam}
    />
  );
}

function PracticeSessionView({
  mode,
  subtopicFilter,
  forceLearn,
}: {
  mode: string | null;
  subtopicFilter: string | null;
  forceLearn: boolean;
}) {
  const navigate = useNavigate();

  const {
    packs,
    responses,
    getTodayMission,
    getWeaknesses,
    getAllItems,
    getPassageById,
    recordResponse,
    reportItem,
  } = useKlevaStore();

  const [sessionQueue] = useState<{ item: Item; reason: string }[]>(() => {
    const selectedAll = getAllItems();
    const everyPackItem = Object.values(packs).flatMap((p) => p.items);
    const seenIds = new Set(responses.map((r) => r.item_id));

    if (subtopicFilter) {
      const nonMock = everyPackItem.filter(
        (i) => i.subtopic_id === subtopicFilter && i.pool !== "mock",
      );
      const pool =
        nonMock.length > 0
          ? nonMock
          : everyPackItem.filter((i) => i.subtopic_id === subtopicFilter);
      const shuffled = selectShuffledPoolItems({
        items: pool,
        seenItemIds: seenIds,
        count: pool.length,
        seed: Date.now(),
      });
      return shuffled.map((item) => ({ item, reason: "Focused topic practice" }));
    }

    if (mode === "mission") {
      const mission = getTodayMission();
      const mapped = mission.allItems
        .map((mi) => {
          const full = selectedAll.find((x) => x.id === mi.item.id);
          return full ? { item: full, reason: mi.reason } : null;
        })
        .filter((x): x is { item: Item; reason: string } => x !== null);
      if (mapped.length > 0) return mapped;
    }

    const nonMock = selectedAll.filter((i) => i.pool !== "mock");
    return selectShuffledPoolItems({
      items: nonMock,
      seenItemIds: seenIds,
      count: 10,
      seed: Date.now(),
    }).map((item) => ({ item, reason: "Shuffled practice" }));
  });

  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<OptionKey | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showLessonClass, setShowLessonClass] = useState(() => {
    if (forceLearn) return true;
    if (!subtopicFilter) return false;
    const first = sessionQueue[0]?.item;
    if (!first) return false;
    const band = getWeaknesses().find((w) => w.subtopic_id === first.subtopic_id)?.band;
    return !band || band === "weak" || band === "not_started";
  });
  const [aiLessonOverride, setAiLessonOverride] = useState<InteractiveLesson | null>(null);
  const [refreshingAiLesson, setRefreshingAiLesson] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportSaved, setReportSaved] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [itemSeconds, setItemSeconds] = useState(0);

  const sessionIdRef = useRef(`prac-${Date.now()}`);
  const startRef = useRef(Date.now());

  const currentEntry = sessionQueue[index];
  const currentItem = currentEntry?.item;

  useEffect(() => {
    if (!currentItem || submitted || showLessonClass) return;
    const id = window.setInterval(() => {
      setItemSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentItem, submitted, showLessonClass]);

  const activeLesson = useMemo(() => {
    if (!currentItem) return null;
    if (aiLessonOverride && aiLessonOverride.subtopic_id === currentItem.subtopic_id) {
      return aiLessonOverride;
    }
    return getLocalInteractiveLesson(currentItem.subtopic_id, currentItem.subject);
  }, [currentItem, aiLessonOverride]);

  async function handleRefreshAiLesson() {
    if (!currentItem) return;
    setRefreshingAiLesson(true);
    const fresh = await generateDynamicAiLesson({
      subject: currentItem.subject,
      subtopicId: currentItem.subtopic_id,
    });
    if (fresh) {
      setAiLessonOverride(fresh);
    }
    setRefreshingAiLesson(false);
  }

  const summaryCard = useMemo(() => {
    if (!currentItem) return null;
    return getConceptPrimerForSubtopic(currentItem.subtopic_id, currentItem.subject);
  }, [currentItem]);

  const passage = useMemo(() => {
    if (!currentItem?.passage_id) return undefined;
    return getPassageById(currentItem.passage_id);
  }, [currentItem, getPassageById]);

  async function handleSelectOption(key: OptionKey) {
    if (!currentItem || submitted) return;
    setChosen(key);
    setSubmitted(true);
    const isCorrect = key === currentItem.answer;
    if (isCorrect) setCorrectCount((c) => c + 1);

    await recordResponse({
      item: currentItem,
      choice: key,
      correct: isCorrect,
      idk: false,
      timeMs: Date.now() - startRef.current,
      context: mode === "mission" ? "mission" : "practice",
      sessionId: sessionIdRef.current,
    });
  }

  function handleNext() {
    if (index + 1 >= sessionQueue.length) {
      setIndex(sessionQueue.length);
      return;
    }
    setIndex((i) => i + 1);
    setChosen(null);
    setSubmitted(false);
    setShowReport(false);
    setReportSaved(false);
    setItemSeconds(0);
    startRef.current = Date.now();
  }

  useEffect(() => {
    if (!currentItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const key = e.key.toUpperCase();
      if (!submitted) {
        if (key === "A" || key === "B" || key === "C" || key === "D") {
          void handleSelectOption(key as OptionKey);
        } else if (key === "1" || key === "2" || key === "3" || key === "4") {
          void handleSelectOption(OPTION_KEYS[Number(key) - 1]!);
        }
      } else if (e.key === "Enter") {
        handleNext();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (sessionQueue.length === 0) {
    return (
      <AppShell hideNav>
        <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-6">
          <h1 className="text-xl font-bold text-[#111827]">No items queued</h1>
          <p className="text-sm text-[#4B5563]">
            No practice questions were found for this filter yet.
          </p>
          <Link
            to="/today"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#064E3B] px-4 text-sm font-semibold text-white"
          >
            Back to Today
          </Link>
        </div>
      </AppShell>
    );
  }

  if (index >= sessionQueue.length || !currentItem) {
    return (
      <AppShell hideNav>
        <div className="mx-auto max-w-xl space-y-6 rounded-xl border border-[#DDD9CE] bg-white p-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[#111827]">Session complete</h1>
            <p className="text-sm text-[#4B5563] tabular-nums">
              You got {correctCount} out of {sessionQueue.length} right, and your mastery
              map and pacing metrics have been updated.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#064E3B] px-5 text-sm font-semibold text-white hover:bg-[#043B2D]"
            >
              <span>View updated report</span>
              <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/today")}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-5 text-sm font-semibold text-[#111827] hover:bg-[#ECEAE3]"
            >
              Back to Today
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  const isCorrect = submitted && chosen === currentItem.answer;

  if (showLessonClass && activeLesson) {
    return (
      <AppShell hideNav>
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-[#DDD9CE] pb-4">
            <Link
              to="/practice"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Study</span>
            </Link>
            <span className="text-xs font-semibold text-[#4B5563]">
              {SUBJECT_NAME_MAP[currentItem.subject]} Mini-Class
            </span>
          </div>

          <InteractiveLessonDeck
            lesson={activeLesson}
            onStartPractice={() => {
              setShowLessonClass(false);
              setItemSeconds(0);
              startRef.current = Date.now();
            }}
            onRefreshAi={handleRefreshAiLesson}
            refreshingAi={refreshingAiLesson}
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell hideNav>
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3 border-b border-[#DDD9CE] pb-4">
          <Link
            to="/today"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Exit</span>
          </Link>

          <div className="text-center">
            <p className="text-xs font-bold text-[#111827]">{currentEntry.reason}</p>
            <p className="text-[11px] text-[#4B5563] tabular-nums">
              Item {index + 1} of {sessionQueue.length} ({SUBJECT_NAME_MAP[currentItem.subject]})
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLessonClass(true)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg border border-[#DDD9CE] bg-white px-3 text-xs font-semibold text-[#064E3B] hover:bg-[#EDF5F2]"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Class</span>
            </button>
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums ${
                itemSeconds > 40
                  ? "bg-amber-50 text-[#B45309]"
                  : "bg-[#ECEAE3] text-[#111827]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {itemSeconds}s
            </span>
          </div>
        </div>

        {summaryCard && (
          <div className="rounded-xl border border-[#DDD9CE] bg-white">
            <button
              type="button"
              aria-expanded={showSummary}
              onClick={() => setShowSummary((s) => !s)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-bold text-[#064E3B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>Quick refresher: {summaryCard.title}</span>
              </span>
              {showSummary ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {showSummary && (
              <div className="space-y-3 border-t border-[#ECEAE3] px-4 py-4 text-xs leading-relaxed text-[#111827]">
                <p>{summaryCard.whatItIs}</p>
                <p className="rounded-lg bg-[#F6F5F0] p-3 font-medium">
                  <strong>Key rule:</strong> <MathText text={summaryCard.keyRule} />
                </p>
                <p>
                  <strong>Example:</strong> <MathText text={summaryCard.workedExample} />
                </p>
                <div>
                  <p className="font-semibold text-[#B45309]">Common exam traps:</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[#4B5563]">
                    {summaryCard.commonTraps.map((trap, idx) => (
                      <li key={idx}>
                        <MathText text={trap} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {passage && (
          <div className="rounded-xl border border-[#DDD9CE] bg-white p-4 text-sm leading-relaxed text-[#111827]">
            <p className="mb-1.5 text-xs font-bold text-[#064E3B]">
              {passage.title ?? "Reading Passage"}
            </p>
            <p>{passage.text}</p>
          </div>
        )}

        <div className="rounded-xl border border-[#DDD9CE] bg-white p-5 sm:p-6">
          <p className="text-base leading-relaxed font-medium text-[#111827] sm:text-lg">
            <MathText text={currentItem.stem} />
          </p>
        </div>

        <div className="space-y-2.5">
          {OPTION_KEYS.map((key) => {
            const isAnswer = key === currentItem.answer;
            const isPicked = chosen === key;

            let rowClass =
              "border-[#DDD9CE] bg-white text-[#111827] hover:border-[#064E3B]/50";
            let badgeClass = "border-[#DDD9CE] bg-[#F6F5F0] text-[#4B5563]";

            if (submitted) {
              if (isAnswer) {
                rowClass = "border-[#047857] bg-emerald-50 text-[#111827]";
                badgeClass = "border-[#047857] bg-[#047857] text-white";
              } else if (isPicked) {
                rowClass = "border-[#B91C1C] bg-red-50 text-[#111827]";
                badgeClass = "border-[#B91C1C] bg-[#B91C1C] text-white";
              } else {
                rowClass = "border-[#ECEAE3] bg-[#FAF9F5] text-[#4B5563]";
              }
            }

            return (
              <button
                key={key}
                type="button"
                disabled={submitted}
                onClick={() => void handleSelectOption(key)}
                className={`flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B] disabled:cursor-default ${rowClass}`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${badgeClass}`}
                  >
                    {key}
                  </span>
                  <span className="text-sm leading-relaxed font-medium sm:text-base">
                    <MathText text={currentItem.options[key]} />
                  </span>
                </div>

                {submitted && isAnswer && (
                  <CheckCircle2
                    className="h-5 w-5 shrink-0 text-[#047857]"
                    aria-hidden="true"
                  />
                )}
                {submitted && isPicked && !isAnswer && (
                  <XCircle
                    className="h-5 w-5 shrink-0 text-[#B91C1C]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {submitted && (
          <section
            aria-live="polite"
            className="space-y-4 rounded-xl border border-[#DDD9CE] bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-[#ECEAE3] pb-3">
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-[#047857]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#047857]">
                      Correct (Option {currentItem.answer}, {itemSeconds}s)
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-[#B91C1C]" aria-hidden="true" />
                    <span className="text-sm font-bold text-[#B91C1C]">
                      Not quite. Answer is Option {currentItem.answer}
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowReport((r) => !r)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Report</span>
              </button>
            </div>

            {showReport && (
              <div className="rounded-lg border border-[#DDD9CE] bg-[#F6F5F0] p-3 text-xs">
                {reportSaved ? (
                  <p className="font-semibold text-[#047857]">
                    Thanks. This question has been queued for review.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-[#111827]">What is wrong?</span>
                    {["Wrong answer", "Unclear wording", "Formula typo"].map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => {
                          reportItem(currentItem.id, reason);
                          setReportSaved(true);
                        }}
                        className="min-h-9 cursor-pointer rounded-md border border-[#DDD9CE] bg-white px-2.5 font-medium text-[#111827] hover:bg-[#ECEAE3]"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {currentItem.explanation.speed_trick && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-[#111827]">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
                <div>
                  <p className="font-bold text-[#B45309]">
                    UTME Speed Trick (beat the 40s clock)
                  </p>
                  <p className="mt-0.5">
                    <MathText text={currentItem.explanation.speed_trick} />
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-3 text-sm leading-relaxed text-[#111827]">
              <p>
                <strong>Key idea:</strong>{" "}
                <MathText text={currentItem.explanation.key_idea} />
              </p>

              <ol className="list-decimal space-y-1.5 pl-5 text-[#111827]">
                {currentItem.explanation.steps.map((step, i) => (
                  <li key={i}>
                    <MathText text={step} />
                  </li>
                ))}
              </ol>

              {chosen && !isCorrect && currentItem.explanation.why_not[chosen] && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#B91C1C]">
                  <strong>Why Option {chosen} is wrong:</strong>{" "}
                  <MathText text={currentItem.explanation.why_not[chosen]!} />
                </p>
              )}

              {currentItem.explanation.tip && (
                <p className="flex items-start gap-2 rounded-lg bg-[#F6F5F0] p-3 text-xs text-[#111827]">
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong>Kleva tip:</strong>{" "}
                    <MathText text={currentItem.explanation.tip} />
                  </span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#043B2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
            >
              <span>
                {index + 1 >= sessionQueue.length ? "Finish session" : "Next question"}
              </span>
              <ArrowRight className="h-4 w-4 text-amber-300" aria-hidden="true" />
            </button>
          </section>
        )}
      </div>
    </AppShell>
  );
}
