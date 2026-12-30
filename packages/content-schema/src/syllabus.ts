import { z } from "zod";

export const SubjectCodeSchema = z.enum(["ENG", "MTH", "BIO", "CHM", "PHY"]);
export type SubjectCode = z.infer<typeof SubjectCodeSchema>;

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
