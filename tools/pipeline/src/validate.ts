import {
  ItemSchema,
  type Item,
  type SubjectSyllabus,
} from "@kleva/content-schema";

export interface ValidationIssue {
  itemId: string;
  message: string;
}

function tokenizeStem(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function validateBankItems(
  rawItems: readonly unknown[],
  syllabiBySubject: ReadonlyMap<string, SubjectSyllabus>,
): { items: Item[]; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const validItems: Item[] = [];
  const seenIds = new Set<string>();
  const stemTokensBySubject = new Map<
    string,
    { id: string; tokens: Set<string> }[]
  >();

  for (let idx = 0; idx < rawItems.length; idx++) {
    const raw = rawItems[idx];
    const parsed = ItemSchema.safeParse(raw);
    const fallbackId =
      typeof raw === "object" && raw !== null && "id" in raw
        ? String((raw as { id: unknown }).id)
        : `index-${idx}`;

    if (!parsed.success) {
      issues.push({
        itemId: fallbackId,
        message: parsed.error.issues.map((e) => e.message).join("; "),
      });
      continue;
    }

    const item = parsed.data;
    if (seenIds.has(item.id)) {
      issues.push({ itemId: item.id, message: `Duplicate item id ${item.id}` });
      continue;
    }
    seenIds.add(item.id);

    const syllabus = syllabiBySubject.get(item.subject);
    if (!syllabus) {
      issues.push({
        itemId: item.id,
        message: `No syllabus loaded for subject ${item.subject}`,
      });
      continue;
    }

    const validSubtopics = new Set(
      syllabus.topics.flatMap((t) => t.subtopics.map((s) => s.id)),
    );
    if (!validSubtopics.has(item.subtopic_id)) {
      issues.push({
        itemId: item.id,
        message: `Unknown subtopic_id ${item.subtopic_id}`,
      });
      continue;
    }

    // Distinct options check (case-sensitive so Oral Stress capitalization remains distinct)
    const optValues = [
      item.options.A.trim(),
      item.options.B.trim(),
      item.options.C.trim(),
      item.options.D.trim(),
    ];
    if (new Set(optValues).size < 4) {
      issues.push({
        itemId: item.id,
        message: "Duplicate option values detected",
      });
      continue;
    }

    // Enforce project punctuation rule (no em dashes)
    const serialized = JSON.stringify(item);
    if (serialized.includes("—")) {
      issues.push({
        itemId: item.id,
        message: "Item contains forbidden em dash character",
      });
      continue;
    }

    // Check near-duplicate stems within same subject
    const tokens = tokenizeStem(item.stem);
    const existingList = stemTokensBySubject.get(item.subject) ?? [];
    const nearDup = existingList.find(
      (prev) => jaccardSimilarity(tokens, prev.tokens) >= 0.88 && tokens.size >= 6,
    );
    if (nearDup) {
      issues.push({
        itemId: item.id,
        message: `Near-duplicate stem with ${nearDup.id}`,
      });
      continue;
    }
    existingList.push({ id: item.id, tokens });
    stemTokensBySubject.set(item.subject, existingList);

    validItems.push(item);
  }

  return { items: validItems, issues };
}
