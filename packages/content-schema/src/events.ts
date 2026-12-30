import { z } from "zod";
import { OptionKeySchema } from "./item.js";
import { SubtopicIdSchema } from "./syllabus.js";

export const ResponseContextSchema = z.enum([
  "diagnostic",
  "mission",
  "practice",
  "mock",
]);
export type ResponseContext = z.infer<typeof ResponseContextSchema>;

export const ResponseEventSchema = z
  .object({
    id: z.string().uuid(),
    user_id: z.string().min(1),
    item_id: z.string().min(3),
    subtopic_id: SubtopicIdSchema,
    choice: OptionKeySchema.nullable(),
    correct: z.boolean(),
    idk: z.boolean(),
    time_ms: z.number().int().nonnegative(),
    context: ResponseContextSchema,
    session_id: z.string().min(1),
    created_at: z.string().datetime(),
    device_id: z.string().min(1),
  })
  .superRefine((ev, ctx) => {
    if (ev.idk && (ev.choice !== null || ev.correct)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "When idk is true, choice must be null and correct must be false",
        path: ["idk"],
      });
    }
  });
export type ResponseEvent = z.infer<typeof ResponseEventSchema>;

export const StudentPlanSchema = z.enum(["free", "weekly", "monthly", "season"]);
export type StudentPlan = z.infer<typeof StudentPlanSchema>;
