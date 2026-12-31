import { z } from "zod";
import { OptionKeySchema } from "./item.js";
import { SubjectCodeSchema, SubtopicIdSchema } from "./syllabus.js";

export const LabWidgetTypeSchema = z.enum([
  "power_ladder",
  "sentence_xray",
  "stress_stepper",
  "mole_bridge",
  "cell_tonicity",
  "timeline_compare",
  "worked_contrast",
]);
export type LabWidgetType = z.infer<typeof LabWidgetTypeSchema>;

export const InteractiveBlankSchema = z.object({
  id: z.string().min(1),
  prompt: z.string().min(3),
  options: z.array(z.string().min(1)).min(2).max(4),
  answer: z.string().min(1),
  feedback_by_option: z.record(z.string(), z.string()).default({}),
  correct_feedback: z.string().min(3),
});
export type InteractiveBlank = z.infer<typeof InteractiveBlankSchema>;

export const LessonChapterSchema = z.object({
  id: z.string().min(2),
  heading: z.string().min(3),
  body: z.string().min(15),
  concrete_example: z
    .object({
      expression: z.string().min(2),
      breakdown: z.string().min(5),
    })
    .optional(),
  lab_widget: z
    .object({
      type: LabWidgetTypeSchema,
      caption: z.string().min(3),
      focus: z.string().optional(),
    })
    .optional(),
  step_builder: z
    .object({
      problem: z.string().min(5),
      blanks: z.array(InteractiveBlankSchema).min(1).max(3),
    })
    .optional(),
});
export type LessonChapter = z.infer<typeof LessonChapterSchema>;

export const ReadyCheckItemSchema = z.object({
  question: z.string().min(5),
  options: z.object({
    A: z.string().min(1),
    B: z.string().min(1),
    C: z.string().min(1),
    D: z.string().min(1),
  }),
  answer: OptionKeySchema,
  hint: z.string().min(4),
  explanation: z.string().min(5),
});
export type ReadyCheckItem = z.infer<typeof ReadyCheckItemSchema>;

export const LessonDocumentSchema = z.object({
  subtopic_id: SubtopicIdSchema,
  subject: SubjectCodeSchema,
  title: z.string().min(3),
  subtitle: z.string().min(6),
  chapters: z.array(LessonChapterSchema).min(3).max(6),
  rules_recap: z
    .array(
      z.object({
        label: z.string().min(2),
        formula_or_rule: z.string().min(3),
      }),
    )
    .min(1),
  ready_check: z.array(ReadyCheckItemSchema).min(1).max(3),
  speed_trick: z.string().min(5),
  ai_prompt_suggestions: z.array(z.string().min(4)).min(2).max(4),
});
export type LessonDocument = z.infer<typeof LessonDocumentSchema>;

export const LessonCatalogSchema = z.object({
  version: z.number().int().positive(),
  lessons: z.array(LessonDocumentSchema).min(1),
});
export type LessonCatalog = z.infer<typeof LessonCatalogSchema>;
