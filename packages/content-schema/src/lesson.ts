import { z } from "zod";
import { OptionKeySchema } from "./item.js";
import { SubjectCodeSchema, SubtopicIdSchema } from "./syllabus.js";

export const GuidedLessonStepSchema = z.object({
  title: z.string().min(2),
  explanation: z.string().min(5),
  check_prompt: z.string().min(3).optional(),
  check_answer: z.string().min(1).optional(),
});
export type GuidedLessonStep = z.infer<typeof GuidedLessonStepSchema>;

export const InteractiveLessonSchema = z.object({
  subtopic_id: SubtopicIdSchema,
  subject: SubjectCodeSchema,
  title: z.string().min(3),
  intuition: z.string().min(8),
  core_rule: z.string().min(5),
  guided_example: z.object({
    prompt: z.string().min(5),
    steps: z.array(GuidedLessonStepSchema).min(2).max(5),
  }),
  checkpoint: z.object({
    question: z.string().min(5),
    options: z.object({
      A: z.string().min(1),
      B: z.string().min(1),
      C: z.string().min(1),
      D: z.string().min(1),
    }),
    answer: OptionKeySchema,
    hint: z.string().min(4),
  }),
  speed_trick: z.string().min(5),
  common_traps: z.array(z.string().min(3)).min(1),
});
export type InteractiveLesson = z.infer<typeof InteractiveLessonSchema>;

export const InteractiveLessonCatalogSchema = z.object({
  version: z.number().int().positive(),
  lessons: z.array(InteractiveLessonSchema),
});
export type InteractiveLessonCatalog = z.infer<
  typeof InteractiveLessonCatalogSchema
>;
