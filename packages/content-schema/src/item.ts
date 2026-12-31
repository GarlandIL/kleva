import { z } from "zod";
import { SubjectCodeSchema, SubtopicIdSchema } from "./syllabus.js";

export const OptionKeySchema = z.enum(["A", "B", "C", "D"]);
export type OptionKey = z.infer<typeof OptionKeySchema>;

export const ItemPoolSchema = z.enum(["practice", "mock", "diagnostic"]);
export type ItemPool = z.infer<typeof ItemPoolSchema>;

export const ItemStatusSchema = z.enum([
  "draft",
  "in_review",
  "published",
  "flagged",
  "retired",
]);
export type ItemStatus = z.infer<typeof ItemStatusSchema>;

export const ItemSourceSchema = z.enum([
  "ai_generated",
  "human_authored",
  "oer_adapted",
]);
export type ItemSource = z.infer<typeof ItemSourceSchema>;

export const ExplanationSchema = z.object({
  key_idea: z.string().min(3),
  steps: z.array(z.string().min(1)).min(1),
  why_not: z.record(OptionKeySchema, z.string().min(1)).default({}),
  tip: z.string().min(1).optional(),
  speed_trick: z.string().min(3).optional(),
});
export type Explanation = z.infer<typeof ExplanationSchema>;

export const MediaAttachmentSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["svg", "png", "webp"]),
  url: z.string().min(1),
  alt: z.string().min(1),
});
export type MediaAttachment = z.infer<typeof MediaAttachmentSchema>;

export const PassageSchema = z.object({
  id: z.string().min(3),
  subject: SubjectCodeSchema,
  type: z.enum(["comprehension", "cloze"]),
  title: z.string().min(1).optional(),
  text: z.string().min(20),
});
export type Passage = z.infer<typeof PassageSchema>;

export const ItemSchema = z
  .object({
    id: z.string().min(3),
    subject: SubjectCodeSchema,
    subtopic_id: SubtopicIdSchema,
    secondary_subtopics: z.array(SubtopicIdSchema).default([]),
    stem: z.string().min(3),
    options: z.object({
      A: z.string().min(1),
      B: z.string().min(1),
      C: z.string().min(1),
      D: z.string().min(1),
    }),
    answer: OptionKeySchema,
    difficulty: z.union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
    ]),
    b: z.number().min(-4).max(4).optional(),
    avg_time_s: z.number().positive().default(60),
    pool: ItemPoolSchema,
    explanation: ExplanationSchema,
    passage_id: z.string().nullable().default(null),
    media: z.array(MediaAttachmentSchema).default([]),
    source: ItemSourceSchema,
    status: ItemStatusSchema,
    reviewed_by: z.string().nullable().default(null),
    version: z.number().int().positive().default(1),
  })
  .superRefine((item, ctx) => {
    if (!item.subtopic_id.startsWith(`${item.subject}.`)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `subtopic_id ${item.subtopic_id} must belong to subject ${item.subject}`,
        path: ["subtopic_id"],
      });
    }
    if (item.status === "published" && !item.reviewed_by) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Published items must have reviewed_by set",
        path: ["reviewed_by"],
      });
    }
  });
export type Item = z.infer<typeof ItemSchema>;

export const ContentPackSchema = z.object({
  subject: SubjectCodeSchema,
  version: z.number().int().positive(),
  generated_at: z.string().datetime(),
  subtopics: z.array(
    z.object({
      id: SubtopicIdSchema,
      topic_id: z.string(),
      topic_name: z.string(),
      name: z.string(),
      jamb_weight: z.number().gt(0).lte(1),
      prereqs: z.array(SubtopicIdSchema),
    }),
  ),
  passages: z.array(PassageSchema).default([]),
  items: z.array(ItemSchema),
});
export type ContentPack = z.infer<typeof ContentPackSchema>;
