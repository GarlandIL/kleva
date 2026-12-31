import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SubjectSyllabusSchema, type SubjectSyllabus } from "@kleva/content-schema";
import { validateBankItems } from "./validate.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "../../..");

const syllabusDir = resolve(rootDir, "content/syllabus");
const bankDir = resolve(rootDir, "content/bank");

const syllabi = new Map<string, SubjectSyllabus>();
for (const file of readdirSync(syllabusDir)) {
  if (!file.endsWith(".json")) continue;
  const parsed = SubjectSyllabusSchema.parse(
    JSON.parse(readFileSync(resolve(syllabusDir, file), "utf8")),
  );
  syllabi.set(parsed.subject, parsed);
}

let totalItems = 0;
let totalIssues = 0;

for (const file of readdirSync(bankDir)) {
  if (!file.endsWith(".json")) continue;
  const raw = JSON.parse(readFileSync(resolve(bankDir, file), "utf8")) as {
    items?: unknown[];
  };
  const items = raw.items ?? [];
  const res = validateBankItems(items, syllabi);
  totalItems += res.items.length;
  totalIssues += res.issues.length;
  console.log(`${file}: ${res.items.length} valid, ${res.issues.length} issues`);
  for (const iss of res.issues) {
    console.error(`  [${iss.itemId}] ${iss.message}`);
  }
}

console.log(`Total valid items: ${totalItems}, issues: ${totalIssues}`);
if (totalIssues > 0) {
  process.exit(1);
}
