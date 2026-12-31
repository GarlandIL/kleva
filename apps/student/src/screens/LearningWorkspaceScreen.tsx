import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  MessageSquare,
  Send,
  X,
  XCircle,
} from "lucide-react";
import type { LessonDocument, OptionKey, SubjectCode } from "@kleva/content-schema";
import { MathText } from "../components/MathText";
import { CellTonicityLab } from "../components/labs/CellTonicityLab";
import { MoleBridgeLab } from "../components/labs/MoleBridgeLab";
import { PowerLadderLab } from "../components/labs/PowerLadderLab";
import { SentenceXRayLab } from "../components/labs/SentenceXRayLab";
import { StepBuilderExercise } from "../components/labs/StepBuilderExercise";
import { TimelineCompareLab } from "../components/labs/TimelineCompareLab";
import { PACKS_BY_SUBJECT, SUBJECT_NAME_MAP } from "../data/catalog";
import {
  askKlevaTutor,
  fetchDynamicLessonDocument,
  getLessonDocument,
} from "../lib/lessons";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

interface TutorMessage {
  role: "student" | "tutor";
  text: string;
}

export function LearningWorkspaceScreen() {
  const { subtopicId: rawId } = useParams<{ subtopicId: string }>();
  const subtopicId = decodeURIComponent(rawId ?? "MTH.NUM.INDICES");
  return <LearningWorkspaceBody key={subtopicId} subtopicId={subtopicId} />;
}

function LearningWorkspaceBody({ subtopicId }: { subtopicId: string }) {
  const navigate = useNavigate();
  const subjectCode = (subtopicId.split(".")[0] ?? "MTH") as SubjectCode;
  const pack = PACKS_BY_SUBJECT[subjectCode] ?? PACKS_BY_SUBJECT.MTH;
  const subMeta = pack.subtopics.find((s) => s.id === subtopicId);

  const [lesson, setLesson] = useState<LessonDocument>(() =>
    getLessonDocument(subtopicId, pack.subject),
  );
  const [aiUpgradeLoading, setAiUpgradeLoading] = useState(false);

  // Ready check state (per question index)
  const [checkPicks, setCheckPicks] = useState<Record<number, OptionKey>>({});
  const [showHints, setShowHints] = useState<Record<number, boolean>>({});

  // Contextual Kleva Tutor state
  const [tutorInput, setTutorInput] = useState("");
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorHistory, setTutorHistory] = useState<TutorMessage[]>([]);
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false);

  // Personal offline memory note per subtopic
  const noteKey = `kleva_study_note_${subtopicId}`;
  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem(noteKey) ?? "";
    } catch {
      return "";
    }
  });

  function handleNoteChange(val: string) {
    setNote(val);
    try {
      localStorage.setItem(noteKey, val);
    } catch {
      // Ignore storage limits
    }
  }

  async function handleAskTutor(questionText: string) {
    const clean = questionText.trim();
    if (!clean || tutorLoading) return;
    const nextHistory: TutorMessage[] = [
      ...tutorHistory,
      { role: "student", text: clean },
    ];
    setTutorHistory(nextHistory);
    setTutorInput("");
    setTutorLoading(true);

    const res = await askKlevaTutor({
      lesson,
      question: clean,
      activeChapterHeading: lesson.chapters[0]?.heading,
      history: nextHistory,
    });

    setTutorHistory([...nextHistory, { role: "tutor", text: res.reply }]);
    setTutorLoading(false);
  }

  async function handleDeepenLesson() {
    if (aiUpgradeLoading) return;
    setAiUpgradeLoading(true);
    const updated = await fetchDynamicLessonDocument({
      subject: pack.subject,
      subtopicId,
    });
    if (updated) {
      setLesson(updated);
    }
    setAiUpgradeLoading(false);
  }

  const readyCheckSolvedCount = useMemo(
    () =>
      lesson.ready_check.filter((item, idx) => checkPicks[idx] === item.answer).length,
    [lesson.ready_check, checkPicks],
  );

  const canGoDeepOnline =
    Boolean(import.meta.env.VITE_SUPABASE_URL) &&
    Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY);

  function renderLab(type: string, focus?: string) {
    if (type === "power_ladder") return <PowerLadderLab />;
    if (type === "sentence_xray") return <SentenceXRayLab mode="concord" />;
    if (type === "stress_stepper") return <SentenceXRayLab mode="stress" />;
    if (type === "mole_bridge") return <MoleBridgeLab />;
    if (type === "cell_tonicity") return <CellTonicityLab />;
    if (type === "timeline_compare") return <TimelineCompareLab focus={focus} />;
    return null;
  }

  const tutorPanelContent = (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-bold text-[#111827]">Lesson Outline</p>
        <nav aria-label="Lesson sections" className="space-y-1.5 border-l border-[#DDD9CE] pl-3">
          {lesson.chapters.map((ch) => (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              className="block py-1 text-xs leading-snug text-[#4B5563] hover:text-[#064E3B]"
            >
              <MathText text={ch.heading} />
            </a>
          ))}
          <a
            href="#ready-check"
            className="block py-1 text-xs font-semibold text-[#064E3B] hover:underline"
          >
            Ready Check &amp; Speed Shortcut
          </a>
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#DDD9CE] pt-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111827]">Ask Kleva Tutor</h2>
          {canGoDeepOnline && (
            <button
              type="button"
              disabled={aiUpgradeLoading}
              onClick={() => void handleDeepenLesson()}
              className="min-h-11 cursor-pointer text-xs font-semibold text-[#064E3B] hover:underline disabled:opacity-50"
            >
              {aiUpgradeLoading ? "Expanding..." : "Expand lesson notes"}
            </button>
          )}
        </div>

        <p className="text-xs leading-relaxed text-[#4B5563]">
          Stuck on a step or symbol? Ask right here without leaving the page.
        </p>

        <div className="flex flex-wrap gap-1.5">
          {lesson.ai_prompt_suggestions.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void handleAskTutor(prompt)}
              className="min-h-11 cursor-pointer rounded-lg border border-[#DDD9CE] bg-white px-3 py-1.5 text-left text-xs font-medium text-[#111827] hover:border-[#064E3B]"
            >
              <MathText text={prompt} />
            </button>
          ))}
        </div>

        {tutorHistory.length > 0 && (
          <div className="space-y-2.5 border-t border-[#ECEAE3] pt-3">
            {tutorHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`text-xs leading-relaxed ${
                  msg.role === "student"
                    ? "font-semibold text-[#111827]"
                    : "border-l-2 border-[#064E3B] pl-3 text-[#1F2937]"
                }`}
              >
                <span className="mr-1 font-bold text-[#064E3B]">
                  {msg.role === "student" ? "You:" : "Kleva:"}
                </span>
                <MathText text={msg.text} />
              </div>
            ))}
            {tutorLoading && (
              <p className="text-xs text-[#4B5563]">Working through your question...</p>
            )}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAskTutor(tutorInput);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={tutorInput}
            onChange={(e) => setTutorInput(e.target.value)}
            placeholder="Ask about any step..."
            aria-label="Ask Kleva Tutor a question"
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-[#DDD9CE] bg-white px-3 text-xs text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
          />
          <button
            type="submit"
            disabled={tutorLoading || !tutorInput.trim()}
            aria-label="Send question"
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg bg-[#064E3B] text-white hover:bg-[#043B2D] disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      <div className="space-y-2 border-t border-[#DDD9CE] pt-5">
        <label htmlFor="memory-note" className="block text-xs font-bold text-[#111827]">
          My Memory Note (saved offline)
        </label>
        <textarea
          id="memory-note"
          rows={3}
          value={note}
          onChange={(e) => handleNoteChange(e.target.value)}
          placeholder="Write your own shorthand or reminder for this topic..."
          className="w-full rounded-lg border border-[#DDD9CE] bg-white p-3 text-xs leading-relaxed text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#064E3B]"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAF9F5] text-[#111827]">
      <header className="sticky top-0 z-30 border-b border-[#DDD9CE] bg-[#FAF9F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/practice"
              className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827]"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Study</span>
            </Link>
            <span className="hidden truncate text-xs text-[#4B5563] sm:inline">
              / {SUBJECT_NAME_MAP[pack.subject]}
              {subMeta ? ` / ${subMeta.topic_name}` : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(`/practice?subtopic=${encodeURIComponent(subtopicId)}`)
            }
            className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#064E3B] px-3.5 text-xs font-semibold text-white hover:bg-[#043B2D]"
          >
            <span>Practise questions</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 pb-28 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-10 lg:pb-16">
        <article className="min-w-0 max-w-[65ch] lg:col-span-8">
          <header className="space-y-2.5 border-b border-[#DDD9CE] pb-6">
            <p className="text-xs font-semibold text-[#064E3B]">
              {SUBJECT_NAME_MAP[pack.subject]}
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111827] sm:text-4xl">
              {lesson.title}
            </h1>
            <p className="text-base leading-relaxed text-[#4B5563]">{lesson.subtitle}</p>
          </header>

          {lesson.chapters.map((chapter) => (
            <section
              key={chapter.id}
              id={chapter.id}
              className="scroll-mt-20 space-y-4 border-b border-[#DDD9CE] py-7"
            >
              <h2 className="text-xl font-bold tracking-tight text-[#111827]">
                <MathText text={chapter.heading} />
              </h2>
              <p className="text-base leading-[1.7] text-[#1F2937]">
                <MathText text={chapter.body} />
              </p>

              {chapter.concrete_example && (
                <div className="space-y-1.5 border-l-2 border-[#064E3B] pl-4">
                  <p className="font-mono text-sm font-bold text-[#111827]">
                    <MathText text={chapter.concrete_example.expression} />
                  </p>
                  <p className="text-sm leading-relaxed text-[#4B5563]">
                    <MathText text={chapter.concrete_example.breakdown} />
                  </p>
                </div>
              )}

              {chapter.lab_widget && (
                <div>
                  {renderLab(chapter.lab_widget.type, chapter.lab_widget.focus)}
                  <p className="text-xs text-[#4B5563]">{chapter.lab_widget.caption}</p>
                </div>
              )}

              {chapter.step_builder && (
                <StepBuilderExercise
                  problem={chapter.step_builder.problem}
                  blanks={chapter.step_builder.blanks}
                />
              )}
            </section>
          ))}

          <section className="space-y-3 border-b border-[#DDD9CE] py-7">
            <h2 className="text-lg font-bold text-[#111827]">
              Summary of rules you just built
            </h2>
            <dl className="divide-y divide-[#ECEAE3] border-y border-[#DDD9CE]">
              {lesson.rules_recap.map((rule) => (
                <div
                  key={rule.label}
                  className="grid gap-1 py-3 text-sm sm:grid-cols-12 sm:items-baseline"
                >
                  <dt className="font-semibold text-[#111827] sm:col-span-5">
                    <MathText text={rule.label} />
                  </dt>
                  <dd className="text-[#1F2937] sm:col-span-7">
                    <MathText text={rule.formula_or_rule} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section id="ready-check" className="scroll-mt-20 space-y-6 py-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold text-[#111827]">
                Ready check (untimed)
              </h2>
              <span className="text-xs font-semibold text-[#4B5563] tabular-nums">
                {readyCheckSolvedCount} of {lesson.ready_check.length} solved
              </span>
            </div>

            {lesson.ready_check.map((item, qIdx) => {
              const picked = checkPicks[qIdx];
              const isCorrect = picked === item.answer;

              return (
                <div key={qIdx} className="space-y-3 border-b border-[#ECEAE3] pb-6">
                  <p className="text-base font-medium leading-relaxed text-[#111827]">
                    {qIdx + 1}. <MathText text={item.question} />
                  </p>

                  <div className="space-y-2">
                    {OPTION_KEYS.map((key) => {
                      const active = picked === key;
                      const showRight = active && key === item.answer;
                      const showWrong = active && key !== item.answer;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setCheckPicks((prev) => ({ ...prev, [qIdx]: key }))
                          }
                          className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 text-left text-sm transition-colors ${
                            showRight
                              ? "border-[#047857] bg-[#EDF5F2]"
                              : showWrong
                                ? "border-[#B91C1C] bg-red-50"
                                : "border-[#DDD9CE] bg-white hover:border-[#064E3B]/50"
                          }`}
                        >
                          <span
                            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                              showRight
                                ? "border-[#047857] bg-[#047857] text-white"
                                : showWrong
                                  ? "border-[#B91C1C] bg-[#B91C1C] text-white"
                                  : "border-[#DDD9CE] bg-[#FAF9F5] text-[#4B5563]"
                            }`}
                          >
                            {key}
                          </span>
                          <span className="font-medium text-[#111827]">
                            <MathText text={item.options[key]} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {!isCorrect && (
                    <button
                      type="button"
                      onClick={() =>
                        setShowHints((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }))
                      }
                      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#B45309] hover:underline"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{showHints[qIdx] ? "Hide hint" : "Need a hint?"}</span>
                    </button>
                  )}

                  {showHints[qIdx] && !isCorrect && (
                    <p className="border-l-2 border-[#D97706] pl-3 text-xs leading-relaxed text-[#4B5563]">
                      <MathText text={item.hint} />
                    </p>
                  )}

                  {picked && !isCorrect && (
                    <p className="flex items-start gap-1.5 text-xs font-medium text-[#B91C1C]">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Not quite. Check the hint above and test another option.</span>
                    </p>
                  )}

                  {isCorrect && (
                    <p className="flex items-start gap-1.5 text-xs font-medium text-[#047857]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        <MathText text={item.explanation} />
                      </span>
                    </p>
                  )}
                </div>
              );
            })}

            <div className="space-y-1 border-l-2 border-[#D97706] pl-4">
              <p className="text-xs font-bold text-[#B45309]">
                UTME speed trick for exam day
              </p>
              <p className="text-sm leading-relaxed text-[#111827]">
                <MathText text={lesson.speed_trick} />
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() =>
                  navigate(`/practice?subtopic=${encodeURIComponent(subtopicId)}`)
                }
                className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-6 text-sm font-semibold text-white hover:bg-[#043B2D]"
              >
                <span>Move to Timed JAMB Practice</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        </article>

        <aside className="hidden lg:sticky lg:top-20 lg:col-span-4 lg:block lg:self-start lg:border-l lg:border-[#DDD9CE] lg:pl-7">
          {tutorPanelContent}
        </aside>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-[#DDD9CE] bg-white px-4 py-2.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTutorOpen(true)}
          className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#DDD9CE] bg-[#FAF9F5] px-3 text-xs font-semibold text-[#111827]"
        >
          <MessageSquare className="h-4 w-4 text-[#064E3B]" aria-hidden="true" />
          <span>Ask Kleva Tutor</span>
        </button>
        <button
          type="button"
          onClick={() =>
            navigate(`/practice?subtopic=${encodeURIComponent(subtopicId)}`)
          }
          className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#064E3B] px-3 text-xs font-semibold text-white"
        >
          <span>Practise</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {mobileTutorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Lesson Outline and Kleva Tutor"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 lg:hidden"
        >
          <div className="max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-[#DDD9CE] bg-[#FAF9F5] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#DDD9CE] pb-3">
              <span className="text-sm font-bold text-[#111827]">
                Outline &amp; Kleva Tutor
              </span>
              <button
                type="button"
                aria-label="Close tutor drawer"
                onClick={() => setMobileTutorOpen(false)}
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg text-[#4B5563]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {tutorPanelContent}
          </div>
        </div>
      )}
    </div>
  );
}
