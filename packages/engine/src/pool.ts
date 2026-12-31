import type { ItemPool, SubtopicId } from "@kleva/content-schema";
import type { EngineResponse, ItemMeta, SubtopicMeta } from "./types.js";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleFisherYates<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  const rand = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export interface ShuffledPoolOptions<T extends { id: string; pool?: ItemPool }> {
  items: readonly T[];
  seenItemIds: ReadonlySet<string>;
  count: number;
  seed: number;
  preferPool?: ItemPool;
}

export function selectShuffledPoolItems<T extends { id: string; pool?: ItemPool }>({
  items,
  seenItemIds,
  count,
  seed,
  preferPool,
}: ShuffledPoolOptions<T>): T[] {
  if (count <= 0 || items.length === 0) return [];

  const unseen = items.filter((item) => !seenItemIds.has(item.id));
  const seen = items.filter((item) => seenItemIds.has(item.id));

  const prioritize = (arr: T[], salt: number): T[] => {
    if (!preferPool) return shuffleFisherYates(arr, seed + salt);
    const preferred = shuffleFisherYates(
      arr.filter((i) => i.pool === preferPool),
      seed + salt,
    );
    const others = shuffleFisherYates(
      arr.filter((i) => i.pool !== preferPool),
      seed + salt + 7,
    );
    return [...preferred, ...others];
  };

  const ordered = [...prioritize(unseen, 0), ...prioritize(seen, 31)];
  return ordered.slice(0, Math.min(count, ordered.length));
}

export interface PacingTopicStat {
  subtopic_id: SubtopicId;
  avg_seconds: number;
  attempts: number;
  slow_count: number;
}

export interface PacingSummary {
  avg_seconds_per_question: number;
  utme_target_seconds: number;
  slow_ratio: number;
  total_measured: number;
  slowest_topics: PacingTopicStat[];
}

export function computePacingMetrics(
  responses: readonly EngineResponse[],
  _subtopicMap?: ReadonlyMap<SubtopicId, SubtopicMeta>,
): PacingSummary {
  const valid = responses.filter((r) => !r.idk && r.time_ms > 0);
  if (valid.length === 0) {
    return {
      avg_seconds_per_question: 0,
      utme_target_seconds: 40,
      slow_ratio: 0,
      total_measured: 0,
      slowest_topics: [],
    };
  }

  let totalMs = 0;
  let slowCount = 0;
  const byTopic = new Map<
    SubtopicId,
    { totalMs: number; attempts: number; slowCount: number }
  >();

  for (const r of valid) {
    const cappedMs = Math.min(r.time_ms, 180_000);
    totalMs += cappedMs;
    const isSlow = cappedMs > 55_000;
    if (isSlow) slowCount += 1;

    const prev = byTopic.get(r.subtopic_id) ?? {
      totalMs: 0,
      attempts: 0,
      slowCount: 0,
    };
    prev.totalMs += cappedMs;
    prev.attempts += 1;
    if (isSlow) prev.slowCount += 1;
    byTopic.set(r.subtopic_id, prev);
  }

  const slowest_topics: PacingTopicStat[] = Array.from(byTopic.entries())
    .map(([subtopic_id, stat]) => ({
      subtopic_id,
      avg_seconds: Math.round(stat.totalMs / stat.attempts / 100) / 10,
      attempts: stat.attempts,
      slow_count: stat.slowCount,
    }))
    .sort((a, b) => b.avg_seconds - a.avg_seconds)
    .slice(0, 5);

  return {
    avg_seconds_per_question:
      Math.round(totalMs / valid.length / 100) / 10,
    utme_target_seconds: 40,
    slow_ratio: Math.round((slowCount / valid.length) * 100) / 100,
    total_measured: valid.length,
    slowest_topics,
  };
}

export type { ItemMeta };
