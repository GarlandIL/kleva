import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ALL_SUBJECT_CODES,
  CourseCatalogSchema,
  InstitutionCatalogSchema,
  InteractiveLessonCatalogSchema,
  SubjectSyllabusSchema,
} from "../src/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const syllabusDir = resolve(__dirname, "../../../content/syllabus");
const coursesFile = resolve(__dirname, "../../../content/courses/ibass.json");
const institutionsFile = resolve(__dirname, "../../../content/courses/institutions.json");
const coreLessonsFile = resolve(__dirname, "../../../content/lessons/core.json");

describe("syllabus, IBASS course, institution, and lesson JSON files", () => {
  const files = readdirSync(syllabusDir).filter((f) => f.endsWith(".json"));

  it("contains valid syllabus files for all 25 official JAMB UTME subjects", () => {
    for (const code of ALL_SUBJECT_CODES) {
      expect(files, `Missing syllabus file for ${code}`).toContain(`${code}.json`);
    }
  });

  for (const file of files) {
    it(`validates ${file} against SubjectSyllabusSchema and checks prerequisites`, () => {
      const raw = JSON.parse(readFileSync(resolve(syllabusDir, file), "utf8"));
      const parsed = SubjectSyllabusSchema.safeParse(raw);
      expect(parsed.success, parsed.success ? "" : parsed.error.message).toBe(true);
      if (!parsed.success) return;

      const allIds = new Set(
        parsed.data.topics.flatMap((t) => t.subtopics.map((s) => s.id)),
      );
      for (const topic of parsed.data.topics) {
        for (const sub of topic.subtopics) {
          for (const prereq of sub.prereqs) {
            expect(
              allIds.has(prereq),
              `${sub.id} references unknown prereq ${prereq}`,
            ).toBe(true);
            expect(prereq).not.toBe(sub.id);
          }
        }
      }
    });
  }

  it("validates content/courses/ibass.json and institutions.json with referential integrity", () => {
    const rawCourses = JSON.parse(readFileSync(coursesFile, "utf8"));
    const parsedCourses = CourseCatalogSchema.safeParse(rawCourses);
    expect(parsedCourses.success, parsedCourses.success ? "" : parsedCourses.error.message).toBe(true);
    if (!parsedCourses.success) return;

    const courseIds = new Set(parsedCourses.data.courses.map((c) => c.id));
    const rawInst = JSON.parse(readFileSync(institutionsFile, "utf8"));
    const parsedInst = InstitutionCatalogSchema.safeParse(rawInst);
    expect(parsedInst.success, parsedInst.success ? "" : parsedInst.error.message).toBe(true);
    if (!parsedInst.success) return;

    for (const inst of parsedInst.data.institutions) {
      for (const cid of inst.offers_course_ids) {
        expect(courseIds.has(cid), `${inst.id} references unknown course ${cid}`).toBe(true);
      }
      for (const ov of inst.course_overrides) {
        expect(
          inst.offers_course_ids.includes(ov.course_id),
          `${inst.id} override ${ov.course_id} missing from offers_course_ids`,
        ).toBe(true);
      }
    }
  });

  it("validates content/lessons/core.json against InteractiveLessonCatalogSchema", () => {
    const raw = JSON.parse(readFileSync(coreLessonsFile, "utf8"));
    const parsed = InteractiveLessonCatalogSchema.safeParse(raw);
    expect(parsed.success, parsed.success ? "" : parsed.error.message).toBe(true);
    if (parsed.success) {
      expect(parsed.data.lessons.length).toBeGreaterThanOrEqual(8);
    }
  });
});
