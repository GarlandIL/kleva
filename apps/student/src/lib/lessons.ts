import {
  InteractiveLessonCatalogSchema,
  InteractiveLessonSchema,
  type InteractiveLesson,
  type SubjectCode,
  type SubtopicId,
} from "@kleva/content-schema";
import coreLessonsRaw from "../../../../content/lessons/core.json";
import { PACKS_BY_SUBJECT, SUBJECT_NAME_MAP, TOPIC_SUMMARIES } from "../data/catalog";

const CORE_LESSONS = InteractiveLessonCatalogSchema.parse(coreLessonsRaw).lessons;

function getCacheKey(subtopicId: SubtopicId): string {
  return `kleva_lesson_v1_${subtopicId}`;
}

export function getCachedInteractiveLesson(
  subtopicId: SubtopicId,
): InteractiveLesson | null {
  try {
    const raw = localStorage.getItem(getCacheKey(subtopicId));
    if (!raw) return null;
    const parsed = InteractiveLessonSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function cacheInteractiveLesson(lesson: InteractiveLesson): void {
  try {
    localStorage.setItem(getCacheKey(lesson.subtopic_id), JSON.stringify(lesson));
  } catch {
    // Ignore storage quota limits
  }
}

export function getLocalInteractiveLesson(
  subtopicId: SubtopicId,
  subject: SubjectCode,
): InteractiveLesson {
  const cached = getCachedInteractiveLesson(subtopicId);
  if (cached) return cached;

  const authored = CORE_LESSONS.find((l) => l.subtopic_id === subtopicId);
  if (authored) return authored;

  // Fallback builder from verified syllabus and worked question bank items
  const pack = PACKS_BY_SUBJECT[subject];
  const sub = pack.subtopics.find((s) => s.id === subtopicId);
  const matchingItems = pack.items.filter((i) => i.subtopic_id === subtopicId);
  const primary = matchingItems[0] ?? pack.items[0];
  const secondary = matchingItems[1] ?? primary;
  const legacySummary = TOPIC_SUMMARIES[subtopicId];

  const title = legacySummary?.title ?? sub?.name ?? subtopicId;
  const intuition =
    legacySummary?.whatItIs ??
    `In JAMB ${SUBJECT_NAME_MAP[subject]}, ${sub?.name ?? title} sits under ${
      sub?.topic_name ?? subject
    } (${Math.round((sub?.jamb_weight ?? 0.1) * 100)}% exam weight). Master the rule below before timing yourself.`;

  const coreRule =
    legacySummary?.keyRule ??
    primary?.explanation.key_idea ??
    "Apply the official JAMB syllabus rule carefully before eliminating distractors.";

  const exampleSteps = primary?.explanation.steps.length
    ? primary.explanation.steps.slice(0, 3).map((stepText, idx) => ({
        title: `Step ${idx + 1}`,
        explanation: stepText,
      }))
    : [
        {
          title: "Identify the rule tested",
          explanation: coreRule,
        },
        {
          title: "Eliminate weak distractors",
          explanation: `Confirm why Option ${primary?.answer ?? "A"} satisfies every constraint in the stem.`,
        },
      ];

  if (exampleSteps.length === 1) {
    exampleSteps.push({
      title: "Verify final answer",
      explanation: `Option ${primary?.answer ?? "A"} matches all given conditions cleanly.`,
    });
  }

  const traps = legacySummary?.commonTraps?.length
    ? legacySummary.commonTraps
    : Object.entries(primary?.explanation.why_not ?? {})
        .filter(([k, v]) => k !== primary?.answer && Boolean(v))
        .map(([k, v]) => `Distractor ${k}: ${v}`)
        .slice(0, 2);

  return {
    subtopic_id: subtopicId,
    subject,
    title,
    intuition,
    core_rule: coreRule,
    guided_example: {
      prompt: primary?.stem ?? `Sample ${title} problem`,
      steps: exampleSteps,
    },
    checkpoint: {
      question:
        secondary?.stem ??
        `Quick concept check on ${title}: pick the option consistent with the rule above.`,
      options: secondary?.options ?? {
        A: "Apply the exact syllabus definition",
        B: "Guess from surface wording only",
        C: "Skip the constraint check",
        D: "Reverse the formula sign",
      },
      answer: secondary?.answer ?? "A",
      hint:
        secondary?.explanation.tip ??
        secondary?.explanation.key_idea ??
        coreRule,
    },
    speed_trick:
      primary?.explanation.speed_trick ??
      primary?.explanation.tip ??
      coreRule,
    common_traps:
      traps.length > 0
        ? traps
        : ["Rushing past key qualifiers like 'except', 'not', or units in the question."],
  };
}

export async function generateDynamicAiLesson(params: {
  subject: SubjectCode;
  subtopicId: SubtopicId;
}): Promise<InteractiveLesson | null> {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!supabaseUrl || !supabaseKey || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return null;
  }

  const pack = PACKS_BY_SUBJECT[params.subject];
  const sub = pack.subtopics.find((s) => s.id === params.subtopicId);
  if (!sub) return null;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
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
    const parsed = InteractiveLessonSchema.safeParse(payload.lesson);
    if (parsed.success) {
      cacheInteractiveLesson(parsed.data);
      return parsed.data;
    }
    return null;
  } catch {
    return null;
  }
}
