import { z } from "zod";
import { SubjectCodeSchema } from "./syllabus.js";

export const NIGERIAN_ZONES = [
  "South-West",
  "South-East",
  "South-South",
  "North-Central",
  "North-West",
  "North-East",
] as const;

export const NigerianZoneSchema = z.enum(NIGERIAN_ZONES);
export type NigerianZone = z.infer<typeof NigerianZoneSchema>;

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export const NigerianStateSchema = z.enum(NIGERIAN_STATES);
export type NigerianState = z.infer<typeof NigerianStateSchema>;

// Official Federal Government / NUC Educationally Less Developed States (ELDS) list
export const ELDS_STATES: ReadonlySet<NigerianState> = new Set<NigerianState>([
  "Adamawa",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Ebonyi",
  "Gombe",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Nasarawa",
  "Niger",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
]);

export const InstitutionTypeSchema = z.enum(["Federal", "State", "Private"]);
export type InstitutionType = z.infer<typeof InstitutionTypeSchema>;

export const ScreeningTypeSchema = z.enum([
  "Post-UTME CBT (50/30/20)",
  "UTME + O'Level Screening",
]);
export type ScreeningType = z.infer<typeof ScreeningTypeSchema>;

export const CourseOverrideSchema = z.object({
  course_id: z.string().min(2),
  compulsory_subjects: z.array(SubjectCodeSchema).min(1).max(4).optional(),
  elective_options: z.array(SubjectCodeSchema).min(1).optional(),
  olevel_note: z.string().min(3).optional(),
  special_consideration: z.string().min(3).optional(),
  merit_cutoff: z.number().int().min(140).max(400).optional(),
  catchment_cutoff: z.number().int().min(140).max(400).optional(),
  elds_cutoff: z.number().int().min(140).max(400).optional(),
});
export type CourseOverride = z.infer<typeof CourseOverrideSchema>;

export const InstitutionSchema = z.object({
  id: z.string().min(2),
  name: z.string().min(3),
  short_name: z.string().min(2),
  type: InstitutionTypeSchema,
  state: NigerianStateSchema,
  zone: NigerianZoneSchema,
  catchment_states: z.array(NigerianStateSchema),
  national_catchment: z.boolean().optional(),
  screening_type: ScreeningTypeSchema,
  calendar_stability: z.enum(["high", "standard"]).default("standard"),
  merit_offset: z.number().int().min(-30).max(40).default(0),
  offers_course_ids: z.array(z.string().min(2)).min(1),
  course_overrides: z.array(CourseOverrideSchema).default([]),
  notes: z.string().min(3),
});
export type Institution = z.infer<typeof InstitutionSchema>;

export const InstitutionCatalogSchema = z.object({
  version: z.number().int().positive(),
  source: z.string().min(3),
  last_verified: z.string().default("2025/2026 JAMB IBASS Brochure"),
  institutions: z.array(InstitutionSchema).min(1),
});
export type InstitutionCatalog = z.infer<typeof InstitutionCatalogSchema>;
