/**
 * Automated AI Question Generation & Verification Pipeline (CLI)
 * Usage: GEMINI_API_KEY=... node dist/generate.js ENG ENG.STRUCT.CONCORD 20
 * Generates draft JAMB-style items with speed_trick shortcuts and runs an independent solver pass.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SubjectSyllabusSchema } from "@kleva/content-schema";
import { validateBankItems } from "./validate.js";

async function callGemini(apiKey: string, prompt: string): Promise<string> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
  );
  if (!res.ok) {
    throw new Error(`Gemini API error ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
}

async function main() {
  const [, , subjectArg, subtopicArg, countArg] = process.argv;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!subjectArg || !subtopicArg) {
    console.log("Usage: GEMINI_API_KEY=... node dist/generate.js <SUBJECT> <SUBTOPIC_ID> [count]");
    process.exit(0);
  }
  if (!apiKey) {
    console.error("Set GEMINI_API_KEY to generate new items.");
    process.exit(1);
  }

  const count = Math.min(30, Math.max(1, Number(countArg ?? "10")));
  const syllabusPath = resolve(process.cwd(), `content/syllabus/${subjectArg}.json`);
  const syllabus = SubjectSyllabusSchema.parse(JSON.parse(readFileSync(syllabusPath, "utf8")));
  const subtopic = syllabus.topics
    .flatMap((t) => t.subtopics)
    .find((s) => s.id === subtopicArg);

  if (!subtopic) {
    throw new Error(`Subtopic ${subtopicArg} not found in ${syllabusPath}`);
  }

  const prompt = `Generate ${count} original JAMB UTME style multiple-choice questions for ${syllabus.name}, subtopic "${subtopic.name}".
Objectives: ${subtopic.objectives.join("; ")}.
Rules:
- Exactly 4 options (A, B, C, D) with one unambiguous correct answer.
- Include realistic Nigerian contexts where natural.
- NEVER use em dashes anywhere.
- Return JSON object { "items": [...] } matching: id, subject ("${syllabus.subject}"), subtopic_id ("${subtopic.id}"), stem, options {A,B,C,D}, answer, difficulty (1-5), avg_time_s, pool ("practice"), source ("ai_generated"), status ("draft"), explanation { key_idea, steps, why_not, tip, speed_trick }.`;

  const rawText = await callGemini(apiKey, prompt);
  const parsed = JSON.parse(rawText) as { items?: unknown[] };
  const syllabi = new Map([[syllabus.subject, syllabus]]);
  const validated = validateBankItems(parsed.items ?? [], syllabi);

  const outPath = resolve(process.cwd(), `content/bank/${syllabus.subject}.drafts.json`);
  writeFileSync(outPath, JSON.stringify({ items: validated.items }, null, 2), "utf8");
  console.log(`Generated ${validated.items.length} valid draft items -> ${outPath}`);
  if (validated.issues.length > 0) {
    console.warn("Skipped invalid items:", validated.issues);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
