import {
  CourseCatalogSchema,
  InstitutionCatalogSchema,
  SUBJECT_CATALOG,
  SUBJECT_NAME_MAP,
  SubjectSyllabusSchema,
  type ContentPack,
  type CourseRequirement,
  type Institution,
  type Item,
  type Passage,
  type SubjectCode,
  type SubjectSyllabus,
  type SubtopicId,
} from "@kleva/content-schema";
import type { SubtopicMeta } from "@kleva/engine";
import ibassRaw from "../../../../content/courses/ibass.json";
import institutionsRaw from "../../../../content/courses/institutions.json";

export interface TopicSummaryCard {
  subtopic_id: SubtopicId;
  title: string;
  whatItIs: string;
  keyRule: string;
  workedExample: string;
  commonTraps: string[];
}

interface BankJsonFile {
  subject: SubjectCode;
  passages?: Passage[];
  items: Item[];
}

const syllabusModules = import.meta.glob<SubjectSyllabus>(
  "../../../../content/syllabus/*.json",
  { eager: true, import: "default" },
);

const bankModules = import.meta.glob<BankJsonFile>(
  "../../../../content/bank/*.json",
  { eager: true, import: "default" },
);

export const IBASS_COURSES: readonly CourseRequirement[] =
  CourseCatalogSchema.parse(ibassRaw).courses;

export const NIGERIAN_INSTITUTIONS: readonly Institution[] =
  InstitutionCatalogSchema.parse(institutionsRaw).institutions;

export const SYLLABI_BY_SUBJECT: Record<SubjectCode, SubjectSyllabus> = (() => {
  const map = {} as Record<SubjectCode, SubjectSyllabus>;
  for (const mod of Object.values(syllabusModules)) {
    const parsed = SubjectSyllabusSchema.parse(mod);
    map[parsed.subject] = parsed;
  }
  return map;
})();

export const PACKS_BY_SUBJECT: Record<SubjectCode, ContentPack> = (() => {
  const banksBySubj = new Map<SubjectCode, BankJsonFile>();
  for (const mod of Object.values(bankModules)) {
    banksBySubj.set(mod.subject, mod);
  }

  const packs = {} as Record<SubjectCode, ContentPack>;
  for (const info of SUBJECT_CATALOG) {
    const syllabus = SYLLABI_BY_SUBJECT[info.code];
    const bank = banksBySubj.get(info.code);
    packs[info.code] = {
      subject: info.code,
      version: syllabus.version,
      generated_at: "2026-12-31T00:00:00.000Z",
      subtopics: syllabus.topics.flatMap((t) =>
        t.subtopics.map((s) => ({
          id: s.id,
          topic_id: t.id,
          topic_name: t.name,
          name: s.name,
          jamb_weight: s.jamb_weight,
          prereqs: s.prereqs,
        })),
      ),
      passages: bank?.passages ?? [],
      items: bank?.items ?? [],
    };
  }
  return packs;
})();

export const TOPIC_SUMMARIES: Record<string, TopicSummaryCard> = {
  "MTH.NUM.INDICES": {
    subtopic_id: "MTH.NUM.INDICES",
    title: "Laws of Indices",
    whatItIs:
      "Indices are shorthand for repeated multiplication. JAMB uses them to test simplification and exponential equations.",
    keyRule:
      "$a^m \\times a^n = a^{m+n}$, $a^m \\div a^n = a^{m-n}$, $(a^m)^n = a^{mn}$, and $a^{-n} = \\frac{1}{a^n}$.",
    workedExample:
      "Simplify $27^{2/3}$: write $27$ as $3^3$, giving $(3^3)^{2/3} = 3^2 = 9$.",
    commonTraps: [
      "Multiplying bases when adding exponents ($2^3 \\times 2^4 = 2^7$, not $4^7$).",
      "Forgetting $a^0 = 1$ for any $a \\neq 0$.",
      "Treating $2^{-3}$ as negative instead of $\\frac{1}{8}$.",
    ],
  },
  "MTH.NUM.LOGARITHMS": {
    subtopic_id: "MTH.NUM.LOGARITHMS",
    title: "Logarithms",
    whatItIs:
      "A logarithm asks: what power raises the base to give this number? $\\log_b(A) = c$ means $b^c = A$.",
    keyRule:
      "$\\log(MN) = \\log M + \\log N$, $\\log(M/N) = \\log M - \\log N$, and $\\log(M^k) = k\\log M$.",
    workedExample:
      "Solve $\\log_3(x + 2) = 2$: convert to index form $x + 2 = 3^2 = 9$, so $x = 7$.",
    commonTraps: [
      "Splitting $\\log(M + N)$ as $\\log M + \\log N$ (false).",
      "Forgetting implied base $10$ when no base is written.",
    ],
  },
  "ENG.STRUCT.CONCORD": {
    subtopic_id: "ENG.STRUCT.CONCORD",
    title: "Subject-Verb Concord",
    whatItIs:
      "Concord ensures a verb matches its true grammatical subject in number (singular or plural).",
    keyRule:
      "Ignore intervening phrases like 'together with' or 'as well as'. With 'neither...nor', match the verb to the nearer noun.",
    workedExample:
      "Neither Ada nor her brothers ARE coming ('brothers' is nearer and plural).",
    commonTraps: [
      "Being distracted by plural nouns inside 'of...' phrases ('One of the boys IS here').",
      "Treating 'everybody' or 'each' as plural.",
    ],
  },
  "ENG.NOVEL.PLOT_CHARACTERS": {
    subtopic_id: "ENG.NOVEL.PLOT_CHARACTERS",
    title: "The Lekki Headmaster (Prescribed Novel)",
    whatItIs:
      "Kabir Alabi Garba's novel accounts for around 10 questions in JAMB Use of English.",
    keyRule:
      "Know Mr. Adebepo Adewale (Bepo), Stardom Schools in Lekki, and his conflict between relocating abroad ('Japa') and ethical dedication at home.",
    workedExample:
      "Focus on why Bepo hesitates when his family abroad (Seri) presses him to migrate.",
    commonTraps: [
      "Confusing Use of English set novel (The Lekki Headmaster) with elective Literature texts.",
      "Overlooking minor staff interactions and Stardom Schools events.",
    ],
  },
  "GOV.NIG.CONSTITUTIONS": {
    subtopic_id: "GOV.NIG.CONSTITUTIONS",
    title: "Nigerian Colonial Constitutions (1922-1960)",
    whatItIs:
      "One of the highest-yield topics in JAMB Government, tested almost every year.",
    keyRule:
      "Clifford (1922: elective principle), Richards (1946: regionalism), Macpherson (1951: broad consultation), Lyttelton (1954: true federalism).",
    workedExample:
      "Lagos and Calabar gained the first elective seats under the 1922 Clifford Constitution.",
    commonTraps: [
      "Confusing Richards 1946 (regional councils) with Lyttelton 1954 (true federalism).",
      "Forgetting Sir Frederick Lugard's 1914 Amalgamation predated Clifford 1922.",
    ],
  },
};

export function getSubtopicMetaList(subjects: readonly SubjectCode[]): SubtopicMeta[] {
  return subjects.flatMap((subj) =>
    PACKS_BY_SUBJECT[subj].subtopics.map((s) => ({
      id: s.id,
      subject: subj,
      topic_id: s.topic_id,
      name: s.name,
      jamb_weight: s.jamb_weight,
      prereqs: s.prereqs,
    })),
  );
}

export interface SpeedTrickEntry {
  itemId: string;
  subtopicId: SubtopicId;
  subtopicName: string;
  trick: string;
  promptSnippet: string;
}

export function getSpeedTricksForSubject(subject: SubjectCode): SpeedTrickEntry[] {
  const pack = PACKS_BY_SUBJECT[subject];
  const subNameById = new Map(pack.subtopics.map((s) => [s.id, s.name]));
  const entries: SpeedTrickEntry[] = [];
  for (const item of pack.items) {
    if (item.explanation.speed_trick) {
      entries.push({
        itemId: item.id,
        subtopicId: item.subtopic_id,
        subtopicName: subNameById.get(item.subtopic_id) ?? item.subtopic_id,
        trick: item.explanation.speed_trick,
        promptSnippet: item.stem.slice(0, 120),
      });
    }
  }
  return entries;
}

export function getConceptPrimerForSubtopic(
  subtopicId: SubtopicId,
  subject: SubjectCode,
): TopicSummaryCard | null {
  if (TOPIC_SUMMARIES[subtopicId]) {
    return TOPIC_SUMMARIES[subtopicId];
  }
  const pack = PACKS_BY_SUBJECT[subject];
  const sub = pack.subtopics.find((s) => s.id === subtopicId);
  const sample = pack.items.find((i) => i.subtopic_id === subtopicId);
  if (!sub || !sample) return null;

  return {
    subtopic_id: subtopicId,
    title: sub.name,
    whatItIs: `Core JAMB syllabus area under ${sub.topic_name} (${Math.round(sub.jamb_weight * 100)}% subject weight).`,
    keyRule:
      sample.explanation.speed_trick ??
      sample.explanation.key_idea ??
      sample.explanation.steps[0] ??
      "",
    workedExample: `${sample.stem} Correct option ${sample.answer}: ${sample.options[sample.answer]}`,
    commonTraps: Object.entries(sample.explanation.why_not)
      .filter(([opt, reason]) => opt !== sample.answer && Boolean(reason))
      .map(([opt, reason]) => `Option ${opt} trap: ${reason}`)
      .slice(0, 2),
  };
}

export { SUBJECT_CATALOG, SUBJECT_NAME_MAP };
