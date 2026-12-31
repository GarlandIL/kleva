import { z } from "zod";
import { SubjectCodeSchema } from "./syllabus.js";

export const CourseFacultySchema = z.enum([
  "Health Sciences",
  "Engineering & Technology",
  "Sciences",
  "Social & Management Sciences",
  "Arts & Law",
  "Agriculture & Environmental",
  "Education",
]);
export type CourseFaculty = z.infer<typeof CourseFacultySchema>;

export const ElectiveSlotSchema = z.object({
  label: z.string().min(2),
  options: z.array(SubjectCodeSchema).min(1),
});
export type ElectiveSlot = z.infer<typeof ElectiveSlotSchema>;

export const CourseRequirementSchema = z
  .object({
    id: z.string().min(2),
    name: z.string().min(2),
    faculty: CourseFacultySchema,
    compulsory_subjects: z.array(SubjectCodeSchema).min(1).max(4),
    elective_slots: z.array(ElectiveSlotSchema).max(3).default([]),
    olevel_requirements: z.array(z.string().min(2)).min(3),
    cutoff_min: z.number().int().min(140).max(400),
    cutoff_competitive: z.number().int().min(150).max(400),
    cutoff_premier: z.number().int().min(160).max(400),
    notes: z.string().min(3),
  })
  .superRefine((course, ctx) => {
    if (!course.compulsory_subjects.includes("ENG")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${course.id} must include ENG in compulsory_subjects`,
        path: ["compulsory_subjects"],
      });
    }
    if (course.compulsory_subjects.length + course.elective_slots.length !== 4) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `${course.id} compulsory_subjects + elective_slots must equal 4 UTME subjects`,
        path: ["elective_slots"],
      });
    }
  });
export type CourseRequirement = z.infer<typeof CourseRequirementSchema>;

export const CourseCatalogSchema = z.object({
  version: z.number().int().positive(),
  source: z.string().min(3),
  courses: z.array(CourseRequirementSchema).min(1),
});
export type CourseCatalog = z.infer<typeof CourseCatalogSchema>;
