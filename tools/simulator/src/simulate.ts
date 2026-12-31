import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SubjectSyllabusSchema } from "@kleva/content-schema";
import {
  applyResponse,
  createDiagnosticSession,
  deriveTopicClusterId,
  difficultyLevelToB,
  finalizeDiagnosticSkillStates,
  generateDailyMission,
  masteryPercent,
  predictCorrectProbability,
  recordDiagnosticAnswer,
  selectNextDiagnosticItem,
  type ItemMeta,
  type SkillState,
  type SubtopicMeta,
} from "@kleva/engine";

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

function normalApprox(rand: () => number): number {
  // Box-Muller transform
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function pearsonCorrelation(xs: readonly number[], ys: readonly number[]): number {
  const n = xs.length;
  if (n === 0 || n !== ys.length) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i]! - meanX;
    const dy = ys[i]! - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : num / den;
}

export interface SimulationSummary {
  students: number;
  meanDiagnosticItems: number;
  overallCorrelation: number;
  adaptiveWeakGain: number;
  randomWeakGain: number;
}

export function runSimulation(studentCount: number = 1000): SimulationSummary {
  const __dirname = dirname(fileURLToPath(import.meta.url));
  const mthRaw = JSON.parse(
    readFileSync(resolve(__dirname, "../../../content/syllabus/MTH.json"), "utf8"),
  );
  const syllabus = SubjectSyllabusSchema.parse(mthRaw);

  const subtopics: SubtopicMeta[] = syllabus.topics.flatMap((t) =>
    t.subtopics.map((s) => ({
      id: s.id,
      subject: syllabus.subject,
      topic_id: s.topic_id,
      name: s.name,
      jamb_weight: s.jamb_weight,
      prereqs: s.prereqs,
    })),
  );
  const subtopicMap = new Map(subtopics.map((s) => [s.id, s]));

  const items: ItemMeta[] = [];
  for (const sub of subtopics) {
    for (const diff of [1, 2, 3, 4, 5] as const) {
      items.push({
        id: `${sub.id}-D${diff}-1`,
        subtopic_id: sub.id,
        difficulty: diff,
        avg_time_s: 75,
        pool: "diagnostic",
      });
      for (let copy = 1; copy <= 3; copy++) {
        items.push({
          id: `${sub.id}-P${diff}-${copy}`,
          subtopic_id: sub.id,
          difficulty: diff,
          avg_time_s: 75,
          pool: "practice",
        });
      }
    }
  }

  const rand = mulberry32(2027);
  const trueMeans: number[] = [];
  const estMeans: number[] = [];
  let totalDiagItems = 0;

  let adaptiveWeakGainSum = 0;
  let randomWeakGainSum = 0;
  const missionSampleCount = Math.min(200, studentCount);

  const baseNow = Date.parse("2027-01-15T10:00:00.000Z");
  const examDateMs = Date.parse("2027-04-20T08:00:00.000Z");

  for (let sIdx = 0; sIdx < studentCount; sIdx++) {
    const baseAbility = normalApprox(rand) * 1.15;
    const trueByCluster = new Map<string, number>();
    const trueBySubtopic = new Map<string, number>();

    for (const sub of subtopics) {
      const cid = deriveTopicClusterId(sub);
      if (!trueByCluster.has(cid)) {
        trueByCluster.set(cid, baseAbility + normalApprox(rand) * 0.45);
      }
      trueBySubtopic.set(
        sub.id,
        trueByCluster.get(cid)! + normalApprox(rand) * 0.15,
      );
    }

    let diag = createDiagnosticSession("MTH", subtopics, 30);
    while (true) {
      const item = selectNextDiagnosticItem(diag, items);
      if (!item) break;
      const trueTheta = trueBySubtopic.get(item.subtopic_id) ?? baseAbility;
      const b = difficultyLevelToB(item.difficulty);
      const p = predictCorrectProbability(trueTheta, b, 0.2);
      const correct = rand() < p;
      diag = recordDiagnosticAnswer(diag, item, correct, false);
    }

    totalDiagItems += diag.answeredItemIds.length;
    const seededStates = finalizeDiagnosticSkillStates(diag, new Map(), baseNow);

    let trueWeighted = 0;
    let estWeighted = 0;
    for (const sub of subtopics) {
      trueWeighted += sub.jamb_weight * (trueBySubtopic.get(sub.id) ?? 0);
      estWeighted += sub.jamb_weight * (seededStates.get(sub.id)?.theta ?? 0);
    }
    trueMeans.push(trueWeighted);
    estMeans.push(estWeighted);

    if (sIdx < missionSampleCount) {
      // Compare 10 days of adaptive mission vs random practice on weak topics
      const weakSubs = subtopics.filter(
        (sub) => (seededStates.get(sub.id)?.theta ?? 0) < 0,
      );
      if (weakSubs.length > 0) {
        let adaptiveStates = new Map<string, SkillState>(seededStates);
        let randomStates = new Map<string, SkillState>(seededStates);
        const adaptiveTrue = new Map(trueBySubtopic);
        const randomTrue = new Map(trueBySubtopic);
        const practiceItems = items.filter((i) => i.pool === "practice");

        for (let day = 1; day <= 10; day++) {
          const dayMs = baseNow + day * 86_400_000;
          const mission = generateDailyMission({
            selectedSubjects: ["MTH"],
            subtopics,
            items: practiceItems,
            states: adaptiveStates,
            recentExposures: [],
            dailyMinutes: 15,
            examDateMs,
            lastActiveMs: dayMs - 86_400_000,
            lastMockMs: dayMs,
            nowMs: dayMs,
          });

          for (const mItem of mission.allItems) {
            const curTrue = adaptiveTrue.get(mItem.subtopic_id) ?? 0;
            const p = predictCorrectProbability(
              curTrue,
              difficultyLevelToB(mItem.item.difficulty),
              0.2,
            );
            const ok = rand() < p;
            // Worked explanation teaches the subtopic
            adaptiveTrue.set(mItem.subtopic_id, curTrue + (mItem.block === "focus" ? 0.14 : 0.08));
            adaptiveStates = applyResponse(
              adaptiveStates,
              {
                id: `ad-${sIdx}-${day}-${mItem.item.id}`,
                item_id: mItem.item.id,
                subtopic_id: mItem.subtopic_id,
                correct: ok,
                idk: false,
                time_ms: 50_000,
                context: "mission",
                created_at: new Date(dayMs).toISOString(),
              },
              mItem.item,
              subtopicMap,
            ).states;
          }

          for (let q = 0; q < mission.allItems.length; q++) {
            const rndItem =
              practiceItems[Math.floor(rand() * practiceItems.length)]!;
            const curTrue = randomTrue.get(rndItem.subtopic_id) ?? 0;
            const p = predictCorrectProbability(
              curTrue,
              difficultyLevelToB(rndItem.difficulty),
              0.2,
            );
            randomTrue.set(rndItem.subtopic_id, curTrue + 0.08);
            randomStates = applyResponse(
              randomStates,
              {
                id: `rn-${sIdx}-${day}-${q}`,
                item_id: rndItem.id,
                subtopic_id: rndItem.subtopic_id,
                correct: rand() < p,
                idk: false,
                time_ms: 50_000,
                context: "practice",
                created_at: new Date(dayMs).toISOString(),
              },
              rndItem,
              subtopicMap,
            ).states;
          }
        }

        const startWeakAvg =
          weakSubs.reduce(
            (sum, s) => sum + masteryPercent(trueBySubtopic.get(s.id) ?? 0),
            0,
          ) / weakSubs.length;
        const adaptiveWeakAvg =
          weakSubs.reduce(
            (sum, s) => sum + masteryPercent(adaptiveTrue.get(s.id) ?? 0),
            0,
          ) / weakSubs.length;
        const randomWeakAvg =
          weakSubs.reduce(
            (sum, s) => sum + masteryPercent(randomTrue.get(s.id) ?? 0),
            0,
          ) / weakSubs.length;

        adaptiveWeakGainSum += adaptiveWeakAvg - startWeakAvg;
        randomWeakGainSum += randomWeakAvg - startWeakAvg;
      }
    }
  }

  return {
    students: studentCount,
    meanDiagnosticItems: Math.round((totalDiagItems / studentCount) * 10) / 10,
    overallCorrelation:
      Math.round(pearsonCorrelation(trueMeans, estMeans) * 1000) / 1000,
    adaptiveWeakGain:
      Math.round((adaptiveWeakGainSum / missionSampleCount) * 10) / 10,
    randomWeakGain:
      Math.round((randomWeakGainSum / missionSampleCount) * 10) / 10,
  };
}
