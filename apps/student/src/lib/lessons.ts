import {
  LessonCatalogSchema,
  LessonDocumentSchema,
  type LessonDocument,
  type SubjectCode,
  type SubtopicId,
} from "@kleva/content-schema";
import coreLessonsRaw from "../../../../content/lessons/core.json";
import { PACKS_BY_SUBJECT, SUBJECT_NAME_MAP, TOPIC_SUMMARIES } from "../data/catalog";

const CORE_LESSONS = LessonCatalogSchema.parse(coreLessonsRaw).lessons;

function cacheKey(subtopicId: SubtopicId): string {
  return `kleva_lesson_doc_v2_${subtopicId}`;
}

export function getCachedLessonDocument(
  subtopicId: SubtopicId,
): LessonDocument | null {
  try {
    const raw = localStorage.getItem(cacheKey(subtopicId));
    if (!raw) return null;
    const parsed = LessonDocumentSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function cacheLessonDocument(doc: LessonDocument): void {
  try {
    localStorage.setItem(cacheKey(doc.subtopic_id), JSON.stringify(doc));
  } catch {
    // Ignore storage quota limits
  }
}

export function getLessonDocument(
  subtopicId: SubtopicId,
  subject: SubjectCode,
): LessonDocument {
  const cached = getCachedLessonDocument(subtopicId);
  if (cached) return cached;

  const authored = CORE_LESSONS.find((l) => l.subtopic_id === subtopicId);
  if (authored) return authored;

  const pack = PACKS_BY_SUBJECT[subject];
  const sub = pack.subtopics.find((s) => s.id === subtopicId);
  const matchingItems = pack.items.filter((i) => i.subtopic_id === subtopicId);
  const primary = matchingItems[0] ?? pack.items[0];
  const secondary = matchingItems[1] ?? primary;
  const legacySummary = TOPIC_SUMMARIES[subtopicId];

  const title = legacySummary?.title ?? sub?.name ?? subtopicId;
  const coreRule =
    legacySummary?.keyRule ??
    primary?.explanation.key_idea ??
    "Identify the core syllabus principle before eliminating distractors.";

  const stepFeedback: Record<string, string> = {};
  const distractors = (["A", "B", "C", "D"] as const).filter(
    (k) => k !== primary?.answer,
  );
  if (primary) {
    for (const opt of distractors) {
      stepFeedback[primary.options[opt]] =
        primary.explanation.why_not[opt] ??
        `Check option ${opt} against the rule above.`;
    }
  }

  return {
    subtopic_id: subtopicId,
    subject,
    title,
    subtitle:
      legacySummary?.whatItIs ??
      `Build ${title} (${sub?.topic_name ?? SUBJECT_NAME_MAP[subject]}) cleanly from worked examples before timed practice.`,
    chapters: [
      {
        id: "core-intuition",
        heading: `1. What ${title} is testing in JAMB`,
        body:
          legacySummary?.whatItIs ??
          `${title} carries roughly ${Math.round((sub?.jamb_weight ?? 0.1) * 100)}% of exam weight in ${
            SUBJECT_NAME_MAP[subject]
          }. Start with the plain rule below before worrying about exam speed.`,
        concrete_example: {
          expression: primary?.stem ?? `Sample problem on ${title}`,
          breakdown: `${coreRule} Correct option (${primary?.answer ?? "A"}): ${
            primary ? primary.options[primary.answer] : "Apply the rule directly."
          }`,
        },
      },
      {
        id: "step-walkthrough",
        heading: "2. Step-by-step reasoning",
        body:
          primary?.explanation.steps.join(" ") ??
          "Read the exact constraints in the stem, apply the rule systematically, and rule out traps.",
        step_builder: primary
          ? {
              problem: primary.stem,
              blanks: [
                {
                  id: "synth-1",
                  prompt: "Which choice satisfies the core rule cleanly?",
                  options: [
                    primary.options.A,
                    primary.options.B,
                    primary.options.C,
                    primary.options.D,
                  ],
                  answer: primary.options[primary.answer],
                  feedback_by_option: stepFeedback,
                  correct_feedback: primary.explanation.key_idea,
                },
              ],
            }
          : undefined,
      },
      {
        id: "trap-avoidance",
        heading: "3. Common traps to watch out for",
        body:
          legacySummary?.commonTraps.join(" ") ??
          (Object.entries(primary?.explanation.why_not ?? {})
            .filter(([k, v]) => k !== primary?.answer && Boolean(v))
            .map(([k, v]) => `Option ${k} trap: ${v}`)
            .join(" ") ||
            "Always re-read qualifiers such as 'not', 'except', or unit conversions before locking your answer."),
      },
    ],
    rules_recap: [
      { label: "Primary Principle", formula_or_rule: coreRule },
      {
        label: "Exam Shortcut",
        formula_or_rule:
          primary?.explanation.speed_trick ??
          primary?.explanation.tip ??
          "Eliminate two weak options first to boost speed cleanly.",
      },
    ],
    ready_check: [
      {
        question:
          secondary?.stem ??
          `Quick check on ${title}: pick the statement aligned with the core rule.`,
        options: secondary?.options ?? {
          A: "Follow the syllabus rule and units directly",
          B: "Guess from familiar keywords alone",
          C: "Skip the constraint check",
          D: "Reverse the formula relationship",
        },
        answer: secondary?.answer ?? "A",
        hint: secondary?.explanation.tip ?? coreRule,
        explanation:
          secondary?.explanation.key_idea ??
          "Applying the core rule directly resolves the question cleanly.",
      },
    ],
    speed_trick:
      primary?.explanation.speed_trick ??
      primary?.explanation.tip ??
      coreRule,
    ai_prompt_suggestions: [
      `Explain ${title} with a simpler everyday example`,
      "Walk me through the hardest trap on this topic",
      "Give me one more worked example step by step",
    ],
  };
}

export async function fetchDynamicLessonDocument(params: {
  subject: SubjectCode;
  subtopicId: SubtopicId;
}): Promise<LessonDocument | null> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (
    !supabaseUrl ||
    !supabaseKey ||
    (typeof navigator !== "undefined" && !navigator.onLine)
  ) {
    return null;
  }

  const pack = PACKS_BY_SUBJECT[params.subject];
  const sub = pack.subtopics.find((s) => s.id === params.subtopicId);
  if (!sub) return null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${supabaseUrl}/functions/v1/generate-lesson`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        subject: params.subject,
        subjectName: SUBJECT_NAME_MAP[params.subject],
        subtopicId: params.subtopicId,
        subtopicName: sub.name,
        topicName: sub.topic_name,
      }),
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;

    const payload = (await res.json()) as { lesson?: unknown };
    const parsed = LessonDocumentSchema.safeParse(payload.lesson);
    if (parsed.success) {
      cacheLessonDocument(parsed.data);
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function askKlevaTutor(params: {
  lesson: LessonDocument;
  question: string;
  activeChapterHeading?: string;
  history: { role: "student" | "tutor"; text: string }[];
}): Promise<{ source: "ai_tutor" | "local_fallback"; reply: string }> {
  const { lesson, question, activeChapterHeading, history } = params;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (
    supabaseUrl &&
    supabaseKey &&
    (typeof navigator === "undefined" || navigator.onLine)
  ) {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 7000);
      const res = await fetch(`${supabaseUrl}/functions/v1/tutor-chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supabaseKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          subjectName: SUBJECT_NAME_MAP[lesson.subject],
          subtopicName: lesson.title,
          activeChapterHeading,
          lessonContext: lesson.rules_recap
            .map((r) => `${r.label}: ${r.formula_or_rule}`)
            .join("\n"),
          question,
          history: history.slice(-4),
        }),
      });
      window.clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as { source?: string; reply?: string | null };
        if (data.source === "ai_tutor" && data.reply) {
          return { source: "ai_tutor", reply: data.reply };
        }
      }
    } catch {
      // Fall back smoothly offline
    }
  }

  // Deterministic grounded offline explanation matching chapter & rule content
  const qLower = question.toLowerCase();
  const pack = PACKS_BY_SUBJECT[lesson.subject];
  const extraExample = pack.items.find((i) => i.subtopic_id === lesson.subtopic_id);

  if (qLower.includes("easier") || qLower.includes("simpler") || qLower.includes("everyday")) {
    const ch1 = lesson.chapters[0];
    return {
      source: "local_fallback",
      reply: ch1?.concrete_example
        ? `Start small with this concrete example: ${ch1.concrete_example.expression}. ${ch1.concrete_example.breakdown}`
        : `${lesson.chapters[0]?.body ?? lesson.subtitle}`,
    };
  }

  const normalizedQuestion = qLower
    .replace(/[a-z0-9]+\^0/g, " a^0 2^0 zero ")
    .replace(/\^0/g, " a^0 2^0 zero ")
    .replace(/[a-z0-9]+\^-[a-z0-9/{}]+/g, " negative fraction reciprocal ")
    .replace(/\^-/g, " negative fraction reciprocal ");
  const stopWords = new Set([
    "are",
    "can",
    "did",
    "does",
    "equal",
    "equals",
    "explain",
    "for",
    "from",
    "how",
    "instead",
    "into",
    "mean",
    "means",
    "not",
    "please",
    "that",
    "the",
    "this",
    "what",
    "when",
    "where",
    "which",
    "why",
    "with",
  ]);
  const keywords = normalizedQuestion
    .split(/[^a-z0-9^_/]+/)
    .filter((w) => (w.length >= 3 || w.includes("^")) && !stopWords.has(w));

  let bestChapter = lesson.chapters[0];
  let bestScore = 0;
  for (const ch of lesson.chapters) {
    const headingLower = ch.heading.toLowerCase();
    const bodyLower = `${ch.body} ${ch.concrete_example?.expression ?? ""} ${ch.concrete_example?.breakdown ?? ""}`.toLowerCase();
    let score = 0;
    for (const kw of keywords) {
      if (headingLower.includes(kw)) score += 3;
      else if (bodyLower.includes(kw)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestChapter = ch;
    }
  }

  let bestRule = lesson.rules_recap[0];
  let bestRuleScore = 0;
  for (const rule of lesson.rules_recap) {
    const haystack = `${rule.label} ${rule.formula_or_rule}`.toLowerCase();
    const score = keywords.reduce((acc, kw) => acc + (haystack.includes(kw) ? 1 : 0), 0);
    if (score > bestRuleScore) {
      bestRuleScore = score;
      bestRule = rule;
    }
  }

  if (bestScore >= 1 && bestChapter) {
    const ex = bestChapter.concrete_example
      ? ` Example: ${bestChapter.concrete_example.expression} (${bestChapter.concrete_example.breakdown})`
      : "";
    return {
      source: "local_fallback",
      reply: `${bestChapter.heading}: ${bestChapter.body}${ex}`,
    };
  }

  if (bestRuleScore >= 1 && bestRule) {
    return {
      source: "local_fallback",
      reply: `${bestRule.label}: ${bestRule.formula_or_rule}`,
    };
  }

  if (qLower.includes("example") || qLower.includes("problem") || qLower.includes("walk")) {
    return {
      source: "local_fallback",
      reply: extraExample
        ? `Try working through this one: "${extraExample.stem}". Core idea: ${extraExample.explanation.key_idea} Answer (${extraExample.answer}): ${extraExample.options[extraExample.answer]}.`
        : lesson.speed_trick,
    };
  }

  return {
    source: "local_fallback",
    reply: `Key idea for ${lesson.title}: ${lesson.rules_recap[0]?.formula_or_rule ?? lesson.subtitle} Speed tip: ${lesson.speed_trick}`,
  };
}
