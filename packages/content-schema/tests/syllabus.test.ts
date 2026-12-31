import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ALL_SUBJECT_CODES,
  CourseCatalogSchema,
  SubjectSyllabusSchema,
} from "../src/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const syllabusDir = resolve(__dirname, "../../../content/syllabus");
const coursesFile = resolve(__dirname, "../../../content/courses/ibass.json");

describe("syllabus & IBASS course catalog JSON files", () => {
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

  it("validates content/courses/ibass.json against CourseCatalogSchema", () => {
    const raw = JSON.parse(readFileSync(coursesFile, "utf8"));
    const parsed = CourseCatalogSchema.safeParse(raw);
    expect(parsed.success, parsed.success ? "" : parsed.error.message).toBe(true);
  });
});
