import { z } from "zod";

export const ALL_SUBJECT_CODES = [
  "ENG",
  "MTH",
  "PHY",
  "CHM",
  "BIO",
  "AGR",
  "ECO",
  "COM",
  "ACC",
  "GOV",
  "LIT",
  "CRS",
  "IRS",
  "GEO",
  "HIS",
  "CSC",
  "PHE",
  "HEC",
  "ART",
  "MUS",
  "FRE",
  "ARB",
  "HAU",
  "IGB",
  "YOR",
] as const;

export const SubjectCodeSchema = z.enum(ALL_SUBJECT_CODES);
export type SubjectCode = z.infer<typeof SubjectCodeSchema>;

export type SubjectCategory =
  | "compulsory"
  | "science"
  | "commercial"
  | "arts"
  | "language";

export interface SubjectInfo {
  code: SubjectCode;
  name: string;
  category: SubjectCategory;
  exam_question_count: number;
}

export const SUBJECT_CATALOG: readonly SubjectInfo[] = [
  { code: "ENG", name: "Use of English", category: "compulsory", exam_question_count: 60 },
  { code: "MTH", name: "Mathematics", category: "science", exam_question_count: 40 },
  { code: "PHY", name: "Physics", category: "science", exam_question_count: 40 },
  { code: "CHM", name: "Chemistry", category: "science", exam_question_count: 40 },
  { code: "BIO", name: "Biology", category: "science", exam_question_count: 40 },
  { code: "AGR", name: "Agricultural Science", category: "science", exam_question_count: 40 },
  { code: "CSC", name: "Computer Studies", category: "science", exam_question_count: 40 },
  { code: "GEO", name: "Geography", category: "science", exam_question_count: 40 },
  { code: "PHE", name: "Physical & Health Education", category: "science", exam_question_count: 40 },
  { code: "HEC", name: "Home Economics", category: "science", exam_question_count: 40 },
  { code: "ECO", name: "Economics", category: "commercial", exam_question_count: 40 },
  { code: "COM", name: "Commerce", category: "commercial", exam_question_count: 40 },
  { code: "ACC", name: "Principles of Accounts", category: "commercial", exam_question_count: 40 },
  { code: "GOV", name: "Government", category: "arts", exam_question_count: 40 },
  { code: "LIT", name: "Literature in English", category: "arts", exam_question_count: 40 },
  { code: "CRS", name: "Christian Religious Studies", category: "arts", exam_question_count: 40 },
  { code: "IRS", name: "Islamic Religious Studies", category: "arts", exam_question_count: 40 },
  { code: "HIS", name: "History", category: "arts", exam_question_count: 40 },
  { code: "ART", name: "Fine Art", category: "arts", exam_question_count: 40 },
  { code: "MUS", name: "Music", category: "arts", exam_question_count: 40 },
  { code: "FRE", name: "French", category: "language", exam_question_count: 40 },
  { code: "ARB", name: "Arabic", category: "language", exam_question_count: 40 },
  { code: "HAU", name: "Hausa", category: "language", exam_question_count: 40 },
  { code: "IGB", name: "Igbo", category: "language", exam_question_count: 40 },
  { code: "YOR", name: "Yoruba", category: "language", exam_question_count: 40 },
];

export const SUBJECT_NAME_MAP: Record<SubjectCode, string> = Object.fromEntries(
  SUBJECT_CATALOG.map((s) => [s.code, s.name]),
) as Record<SubjectCode, string>;

export const SubtopicIdSchema = z
  .string()
  .regex(/^[A-Z]{3}\.[A-Z0-9_]+\.[A-Z0-9_]+$/, "Expected format SUB.TOPIC.SUBTOPIC");
export type SubtopicId = z.infer<typeof SubtopicIdSchema>;

export const TopicIdSchema = z
  .string()
  .regex(/^[A-Z]{3}\.[A-Z0-9_]+$/, "Expected format SUB.TOPIC");
export type TopicId = z.infer<typeof TopicIdSchema>;

export const SubtopicSchema = z.object({
  id: SubtopicIdSchema,
  topic_id: TopicIdSchema,
  name: z.string().min(2).max(160),
  objectives: z.array(z.string().min(3)).min(1),
  jamb_weight: z.number().gt(0).lte(1),
  prereqs: z.array(SubtopicIdSchema).default([]),
});
export type Subtopic = z.infer<typeof SubtopicSchema>;

export const TopicSchema = z.object({
  id: TopicIdSchema,
  subject: SubjectCodeSchema,
  name: z.string().min(2).max(120),
  order: z.number().int().nonnegative(),
  subtopics: z.array(SubtopicSchema).min(1),
});
export type Topic = z.infer<typeof TopicSchema>;

export const SubjectSyllabusSchema = z
  .object({
    subject: SubjectCodeSchema,
    name: z.string().min(2).max(80),
    exam_question_count: z.number().int().positive(),
    version: z.number().int().positive(),
    topics: z.array(TopicSchema).min(1),
  })
  .superRefine((syllabus, ctx) => {
    const allSubtopics = syllabus.topics.flatMap((t) => t.subtopics);
    const totalWeight = allSubtopics.reduce((sum, s) => sum + s.jamb_weight, 0);
    if (Math.abs(totalWeight - 1) > 0.01) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Subtopic jamb_weight values for ${syllabus.subject} must sum to ~1.0 (got ${totalWeight.toFixed(4)})`,
        path: ["topics"],
      });
    }

    const seenIds = new Set<string>();
    for (const sub of allSubtopics) {
      if (seenIds.has(sub.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate subtopic id: ${sub.id}`,
          path: ["topics"],
        });
      }
      seenIds.add(sub.id);
    }

    for (const topic of syllabus.topics) {
      if (topic.subject !== syllabus.subject) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Topic ${topic.id} subject ${topic.subject} does not match ${syllabus.subject}`,
          path: ["topics"],
        });
      }
      for (const sub of topic.subtopics) {
        if (sub.topic_id !== topic.id) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Subtopic ${sub.id} topic_id ${sub.topic_id} does not match ${topic.id}`,
            path: ["topics"],
          });
        }
      }
    }
  });
export type SubjectSyllabus = z.infer<typeof SubjectSyllabusSchema>;
