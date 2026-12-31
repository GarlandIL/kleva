import { describe, expect, it } from "vitest";
import { ALL_SUBJECT_CODES, ContentPackSchema, LessonDocumentSchema } from "@kleva/content-schema";
import { predictUtmeScore, type SubjectCode, type SubtopicMeta } from "@kleva/engine";
import {
  IBASS_COURSES,
  NIGERIAN_INSTITUTIONS,
  PACKS_BY_SUBJECT,
  getSpeedTricksForSubject,
} from "../src/data/catalog.js";
import { askKlevaTutor, getLessonDocument } from "../src/lib/lessons.js";
import { useKlevaStore } from "../src/store/useKlevaStore.js";

describe("student catalog, all 25 packs & engine integration", () => {
  it("loads and validates packs for all 25 official JAMB UTME subjects", () => {
    for (const code of ALL_SUBJECT_CODES) {
      const pack = PACKS_BY_SUBJECT[code];
      const parsed = ContentPackSchema.safeParse(pack);
      expect(parsed.success, `${code}: ${parsed.success ? "" : parsed.error.message}`).toBe(true);
      expect(pack.items.length).toBeGreaterThanOrEqual(2);
    }
    expect(PACKS_BY_SUBJECT.ENG.items.length).toBeGreaterThanOrEqual(40);
    expect(PACKS_BY_SUBJECT.MTH.items.length).toBeGreaterThanOrEqual(40);
  });

  it("loads IBASS courses, Nigerian institutions, and speed tricks", () => {
    expect(IBASS_COURSES.length).toBeGreaterThanOrEqual(20);
    expect(IBASS_COURSES.some((c) => c.id === "MBBS")).toBe(true);
    expect(NIGERIAN_INSTITUTIONS.length).toBeGreaterThanOrEqual(25);
    expect(getSpeedTricksForSubject("MTH").length).toBeGreaterThan(0);
  });

  it("prescribes daily study range and evaluates university quota fits via store", async () => {
    await useKlevaStore.getState().saveSetup({
      studentName: "Chidi",
      targetCourseId: "CSC",
      targetInstitutionIds: ["UNILAG", "LASU"],
      stateOfOrigin: "Lagos",
      subjects: ["ENG", "MTH", "PHY", "CHM"],
      targetScore: 250,
      weeksToExam: 8,
    });
    const plan = useKlevaStore.getState().getStudyPlan();
    const fits = useKlevaStore.getState().getUniversityFits();
    expect(plan.minMinutesPerDay).toBeGreaterThanOrEqual(20);
    expect(plan.maxMinutesPerDay).toBeGreaterThan(plan.minMinutesPerDay);
    expect(fits).toHaveLength(2);
    expect(fits[0]?.rule.quotaBracket).toBe("catchment");
  });

  it("computes baseline prediction for 4 subjects", () => {
    const subjects: SubjectCode[] = ["ENG", "MTH", "CHM", "PHY"];
    const map = new Map<SubjectCode, SubtopicMeta[]>(
      subjects.map((s) => [
        s,
        [{ id: `${s}.BASE.CORE`, subject: s, jamb_weight: 1, prereqs: [] }],
      ]),
    );
    const pred = predictUtmeScore(subjects, map, new Map(), [], 260, Date.now());
    expect(pred.subjects).toHaveLength(4);
    expect(pred.total_mid).toBe(240);
  });

  it("provides valid multi-chapter LessonDocument for authored and synthesized subtopics", async () => {
    const authored = getLessonDocument("MTH.NUM.INDICES", "MTH");
    expect(LessonDocumentSchema.safeParse(authored).success).toBe(true);
    expect(authored.chapters.length).toBeGreaterThanOrEqual(2);
    expect(authored.ready_check.length).toBeGreaterThanOrEqual(2);

    const yorSub = PACKS_BY_SUBJECT.YOR.subtopics[0]!.id;
    const synthesized = getLessonDocument(yorSub, "YOR");
    expect(LessonDocumentSchema.safeParse(synthesized).success).toBe(true);
    expect(synthesized.chapters.length).toBeGreaterThanOrEqual(2);

    const tutorReply = await askKlevaTutor({
      lesson: authored,
      question: "Why does a^0 equal 1 instead of 0?",
      activeChapterHeading: authored.chapters[0]?.heading,
      history: [],
    });
    expect(tutorReply.source).toBe("local_fallback");
    expect(tutorReply.reply).toContain("2^0 = 1");

    const directReply = await askKlevaTutor({
      lesson: authored,
      question: "Why is a^0 equal to 1?",
      activeChapterHeading: authored.chapters[0]?.heading,
      history: [],
    });
    expect(directReply.source).toBe("local_fallback");
    expect(directReply.reply).toContain("divid");
  });
});
