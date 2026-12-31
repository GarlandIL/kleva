import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ALL_SUBJECT_CODES,
  SubjectSyllabusSchema,
  type SubjectSyllabus,
} from "@kleva/content-schema";
import { validateBankItems } from "../src/validate.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "../../..");
const syllabusDir = resolve(rootDir, "content/syllabus");
const bankDir = resolve(rootDir, "content/bank");

describe("question bank pipeline validator", () => {
  it("validates every item in content/bank against syllabus and quality rules", () => {
    const syllabi = new Map<string, SubjectSyllabus>();
    for (const file of readdirSync(syllabusDir)) {
      if (!file.endsWith(".json")) continue;
      const parsed = SubjectSyllabusSchema.parse(
        JSON.parse(readFileSync(resolve(syllabusDir, file), "utf8")),
      );
      syllabi.set(parsed.subject, parsed);
    }

    const bankFiles = readdirSync(bankDir).filter((f) => f.endsWith(".json"));
    for (const code of ALL_SUBJECT_CODES) {
      expect(bankFiles, `Missing bank file for ${code}`).toContain(`${code}.json`);
    }

    for (const file of bankFiles) {
      const raw = JSON.parse(readFileSync(resolve(bankDir, file), "utf8")) as {
        items?: unknown[];
      };
      const items = raw.items ?? [];
      const res = validateBankItems(items, syllabi);
      expect(
        res.issues,
        `${file} validation issues: ${JSON.stringify(res.issues)}`,
      ).toEqual([]);
      expect(res.items.length).toBe(items.length);
    }
  });
});
