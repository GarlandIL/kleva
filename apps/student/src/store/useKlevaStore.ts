import { create } from "zustand";
import type {
  ContentPack,
  CourseRequirement,
  Institution,
  Item,
  NigerianState,
  OptionKey,
  Passage,
  ResponseContext,
  SubjectCode,
  SubtopicId,
} from "@kleva/content-schema";
import {
  DEFAULT_ENGINE_CONFIG,
  assessUniversityFit,
  computePacingMetrics,
  computePrescribedStudyRange,
  generateDailyMission,
  getWeaknessReport,
  predictUtmeScore,
  replayEvents,
  resolveInstitutionCourseRule,
  selectShuffledPoolItems,
  type DailyMission,
  type ItemMeta,
  type MockScoreSnapshot,
  type OLevelGrade,
  type PacingSummary,
  type ResolvedInstitutionRule,
  type SkillState,
  type StudyPlanPrescription,
  type SubtopicMeta,
  type UniversityFitAssessment,
  type UtmePrediction,
  type WeaknessInsight,
} from "@kleva/engine";
import {
  IBASS_COURSES,
  NIGERIAN_INSTITUTIONS,
  PACKS_BY_SUBJECT,
  getSubtopicMetaList,
} from "../data/catalog";
import { localDb, type StoredResponseEvent } from "../lib/db";

const DEVICE_STORAGE_KEY = "kleva_device_id";
const DEFAULT_EXAM_DATE = "2027-04-20";

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing) return existing;
    const created = crypto.randomUUID();
    localStorage.setItem(DEVICE_STORAGE_KEY, created);
    return created;
  } catch {
    return "local-browser";
  }
}

function makeUuid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return "00000000-0000-4000-8000-" + Date.now().toString(16).padStart(12, "0");
  }
}

export interface LocalReport {
  id: string;
  item_id: string;
  reason: string;
  created_at: string;
}

interface KlevaState {
  initialized: boolean;
  hasCompletedSetup: boolean;
  studentName: string;
  targetCourseId: string | null;
  targetInstitutionIds: string[];
  stateOfOrigin: NigerianState | null;
  selectedSubjects: SubjectCode[];
  targetScore: number;
  dailyMinutes: number;
  constrainedMinutesPerDay: number | null;
  examDate: string;
  olevelGrades: OLevelGrade[];
  packs: Record<SubjectCode, ContentPack>;
  responses: StoredResponseEvent[];
  mockAttempts: MockScoreSnapshot[];
  reports: LocalReport[];
  skillStates: Map<SubtopicId, SkillState>;
  diagnosedSubjects: SubjectCode[];

  initialize: () => Promise<void>;
  saveSetup: (params: {
    studentName?: string;
    targetCourseId: string | null;
    targetInstitutionIds?: string[];
    stateOfOrigin?: NigerianState | null;
    subjects: SubjectCode[];
    targetScore: number;
    weeksToExam?: number;
    examDate?: string;
  }) => Promise<void>;
  saveOLevelGrades: (grades: OLevelGrade[]) => Promise<void>;
  setConstrainedMinutes: (minutes: number | null) => Promise<void>;
  recordResponse: (params: {
    item: Item;
    choice: OptionKey | null;
    correct: boolean;
    idk: boolean;
    timeMs: number;
    context: ResponseContext;
    sessionId: string;
  }) => Promise<void>;
  markSubjectDiagnosed: (subject: SubjectCode) => void;
  recordMockAttempt: (snapshot: MockScoreSnapshot) => void;
  reportItem: (itemId: string, reason: string) => void;
  resetProgress: () => Promise<void>;

  getTargetCourse: () => CourseRequirement | undefined;
  getTargetInstitutions: () => Institution[];
  getPrimaryRule: () => ResolvedInstitutionRule | undefined;
  getUniversityFits: () => UniversityFitAssessment[];
  getStudyPlan: () => StudyPlanPrescription;
  getAllSubtopics: () => SubtopicMeta[];
  getAllItems: () => Item[];
  getShuffledItemsForSubject: (subject: SubjectCode, count: number, seed?: number) => Item[];
  getPassageById: (id: string | null) => Passage | undefined;
  getPrediction: () => UtmePrediction;
  getWeaknesses: () => WeaknessInsight[];
  getPacing: () => PacingSummary;
  getTodayMission: () => DailyMission;
  getStreakDays: () => number;
}

function computeSkillStates(
  responses: readonly StoredResponseEvent[],
  subjects: readonly SubjectCode[],
  packs: Record<SubjectCode, ContentPack>,
): Map<SubtopicId, SkillState> {
  const subtopicList = subjects.flatMap((s) =>
    packs[s].subtopics.map((sub) => ({
      id: sub.id,
      subject: s,
      topic_id: sub.topic_id,
      name: sub.name,
      jamb_weight: sub.jamb_weight,
      prereqs: sub.prereqs,
    })),
  );
  const subtopicMap = new Map<SubtopicId, SubtopicMeta>(
    subtopicList.map((s) => [s.id, s]),
  );

  const itemMap = new Map<string, ItemMeta>();
  for (const s of subjects) {
    for (const item of packs[s].items) {
      itemMap.set(item.id, {
        id: item.id,
        subtopic_id: item.subtopic_id,
        difficulty: item.difficulty,
        b: item.b,
        avg_time_s: item.avg_time_s,
        pool: item.pool,
      });
    }
  }

  return replayEvents(responses, itemMap, subtopicMap, DEFAULT_ENGINE_CONFIG);
}

export const useKlevaStore = create<KlevaState>((set, get) => ({
  initialized: false,
  hasCompletedSetup: false,
  studentName: "",
  targetCourseId: "CSC",
  targetInstitutionIds: [],
  stateOfOrigin: null,
  selectedSubjects: ["ENG", "MTH", "PHY", "CHM"],
  targetScore: 250,
  dailyMinutes: 45,
  constrainedMinutesPerDay: null,
  examDate: DEFAULT_EXAM_DATE,
  olevelGrades: ["B2", "B3", "B3", "C4", "C4"],
  packs: PACKS_BY_SUBJECT,
  responses: [],
  mockAttempts: [],
  reports: [],
  skillStates: new Map(),
  diagnosedSubjects: [],

  initialize: async () => {
    if (get().initialized) return;
    try {
      const [profile, responses] = await Promise.all([
        localDb.profile.get("current"),
        localDb.responses.orderBy("created_at").toArray(),
      ]);

      const subjects = profile?.subjects ?? ["ENG", "MTH", "PHY", "CHM"];
      const packs = PACKS_BY_SUBJECT;
      const skillStates = computeSkillStates(responses, subjects, packs);

      const diagnosedSet = new Set<SubjectCode>();
      for (const r of responses) {
        if (r.context === "diagnostic") {
          const code = r.subtopic_id.split(".")[0] as SubjectCode;
          diagnosedSet.add(code);
        }
      }

      const rawMocks = localStorage.getItem("kleva_mocks");
      const mockAttempts: MockScoreSnapshot[] = rawMocks
        ? (JSON.parse(rawMocks) as MockScoreSnapshot[])
        : [];

      set({
        initialized: true,
        hasCompletedSetup: Boolean(profile),
        studentName: profile?.student_name ?? "",
        targetCourseId: profile?.target_course_id ?? "CSC",
        targetInstitutionIds: profile?.target_institution_ids ?? [],
        stateOfOrigin: profile?.state_of_origin ?? null,
        selectedSubjects: subjects,
        targetScore: profile?.target_score ?? 250,
        dailyMinutes: profile?.daily_minutes ?? 45,
        constrainedMinutesPerDay: profile?.constrained_daily_minutes ?? null,
        examDate: profile?.exam_date ?? DEFAULT_EXAM_DATE,
        olevelGrades: profile?.olevel_grades ?? ["B2", "B3", "B3", "C4", "C4"],
        responses,
        skillStates,
        mockAttempts,
        diagnosedSubjects: Array.from(diagnosedSet),
      });
    } catch {
      set({ initialized: true });
    }
  },

  saveSetup: async ({
    studentName = "",
    targetCourseId,
    targetInstitutionIds = [],
    stateOfOrigin = null,
    subjects,
    targetScore,
    weeksToExam,
    examDate,
  }) => {
    const resolvedExamDate =
      examDate ??
      (weeksToExam
        ? new Date(Date.now() + weeksToExam * 7 * 86_400_000)
            .toISOString()
            .slice(0, 10)
        : DEFAULT_EXAM_DATE);

    const { responses, packs, constrainedMinutesPerDay } = get();
    const nextSkillStates = computeSkillStates(responses, subjects, packs);
    const nowIso = new Date().toISOString();

    set({
      hasCompletedSetup: true,
      studentName: studentName.trim(),
      targetCourseId,
      targetInstitutionIds,
      stateOfOrigin,
      selectedSubjects: subjects,
      targetScore,
      examDate: resolvedExamDate,
      skillStates: nextSkillStates,
    });

    const computedMinutes = get().getStudyPlan().recommendedMinutes;
    set({ dailyMinutes: computedMinutes });

    try {
      await localDb.profile.put({
        id: "current",
        user_id: null,
        student_name: studentName.trim(),
        target_course_id: targetCourseId,
        target_institution_ids: targetInstitutionIds,
        state_of_origin: stateOfOrigin,
        subjects,
        target_score: targetScore,
        daily_minutes: computedMinutes,
        constrained_daily_minutes: constrainedMinutesPerDay,
        exam_date: resolvedExamDate,
        olevel_grades: get().olevelGrades,
        updated_at: nowIso,
      });
    } catch {
      // Fallback if IndexedDB unavailable
    }
  },

  saveOLevelGrades: async (grades) => {
    const normalized = grades.slice(0, 5);
    set({ olevelGrades: normalized });
    try {
      const existing = await localDb.profile.get("current");
      if (existing) {
        await localDb.profile.put({
          ...existing,
          olevel_grades: normalized,
          updated_at: new Date().toISOString(),
        });
      }
    } catch {
      // Ignore
    }
  },

  setConstrainedMinutes: async (minutes) => {
    set({ constrainedMinutesPerDay: minutes });
    try {
      const existing = await localDb.profile.get("current");
      if (existing) {
        await localDb.profile.put({
          ...existing,
          constrained_daily_minutes: minutes,
          updated_at: new Date().toISOString(),
        });
      }
    } catch {
      // Ignore
    }
  },

  recordResponse: async ({ item, choice, correct, idk, timeMs, context, sessionId }) => {
    const event: StoredResponseEvent = {
      id: makeUuid(),
      user_id: "guest",
      item_id: item.id,
      subtopic_id: item.subtopic_id,
      choice,
      correct,
      idk,
      time_ms: Math.max(0, Math.round(timeMs)),
      context,
      session_id: sessionId,
      created_at: new Date().toISOString(),
      device_id: getOrCreateDeviceId(),
      synced: 0,
    };

    try {
      await localDb.responses.put(event);
    } catch {
      // Keep in-memory if IndexedDB blocked
    }

    const nextResponses = [...get().responses, event];
    const nextStates = computeSkillStates(
      nextResponses,
      get().selectedSubjects,
      get().packs,
    );

    set({
      responses: nextResponses,
      skillStates: nextStates,
    });
  },

  markSubjectDiagnosed: (subject) => {
    const current = get().diagnosedSubjects;
    if (!current.includes(subject)) {
      set({ diagnosedSubjects: [...current, subject] });
    }
  },

  recordMockAttempt: (snapshot) => {
    const next = [snapshot, ...get().mockAttempts];
    try {
      localStorage.setItem("kleva_mocks", JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    set({ mockAttempts: next });
  },

  reportItem: (itemId, reason) => {
    const next: LocalReport = {
      id: makeUuid(),
      item_id: itemId,
      reason,
      created_at: new Date().toISOString(),
    };
    set({ reports: [next, ...get().reports] });
  },

  resetProgress: async () => {
    try {
      await localDb.responses.clear();
      await localDb.profile.clear();
      localStorage.removeItem("kleva_mocks");
    } catch {
      // Ignore
    }
    set({
      hasCompletedSetup: false,
      responses: [],
      mockAttempts: [],
      diagnosedSubjects: [],
      skillStates: new Map(),
    });
  },

  getTargetCourse: () => {
    const id = get().targetCourseId;
    return id ? IBASS_COURSES.find((c) => c.id === id) : undefined;
  },

  getTargetInstitutions: () => {
    const ids = get().targetInstitutionIds;
    return NIGERIAN_INSTITUTIONS.filter((i) => ids.includes(i.id));
  },

  getPrimaryRule: () => {
    const course = get().getTargetCourse();
    const inst = get().getTargetInstitutions()[0];
    if (!course || !inst) return undefined;
    return resolveInstitutionCourseRule(course, inst, get().stateOfOrigin);
  },

  getUniversityFits: () => {
    const course = get().getTargetCourse();
    if (!course) return [];
    const saved = get().getTargetInstitutions();
    const pool =
      saved.length > 0
        ? saved
        : NIGERIAN_INSTITUTIONS.filter((i) => i.offers_course_ids.includes(course.id)).slice(
            0,
            4,
          );
    const predicted = get().getPrediction().total_mid;
    return assessUniversityFit({
      predictedScore: predicted,
      course,
      institutions: pool,
      stateOfOrigin: get().stateOfOrigin,
    });
  },

  getStudyPlan: () => {
    const prediction = get().getPrediction();
    const weaknesses = get().getWeaknesses();
    const pacing = get().getPacing();
    const { targetScore, examDate, constrainedMinutesPerDay } = get();
    const weakSubtopicCount = weaknesses.filter((w) => w.band === "weak").length;
    const developingSubtopicCount = weaknesses.filter(
      (w) => w.band === "developing",
    ).length;
    const unseenSubtopicCount = weaknesses.filter(
      (w) => w.band === "not_started",
    ).length;
    const daysLeft = Math.max(14, Math.ceil((Date.parse(examDate) - Date.now()) / 86_400_000));
    const weeksToExam = Math.max(2, Math.round(daysLeft / 7));

    return computePrescribedStudyRange({
      currentScoreMid: prediction.total_mid,
      targetScore,
      weakSubtopicCount,
      developingSubtopicCount,
      unseenSubtopicCount,
      avgSecondsPerQuestion: pacing.total_measured > 0 ? pacing.avg_seconds_per_question : 40,
      weeksToExam,
      constrainedMinutesPerDay,
    });
  },

  getAllSubtopics: () => getSubtopicMetaList(get().selectedSubjects),

  getAllItems: () => {
    const { selectedSubjects, packs } = get();
    return selectedSubjects.flatMap((s) => packs[s].items);
  },

  getShuffledItemsForSubject: (subject, count, seed = Date.now()) => {
    const seen = new Set(get().responses.map((r) => r.item_id));
    const items = get().packs[subject].items;
    return selectShuffledPoolItems({
      items,
      seenItemIds: seen,
      count,
      seed,
      preferPool: "mock",
    });
  },

  getPassageById: (id) => {
    if (!id) return undefined;
    const { selectedSubjects, packs } = get();
    for (const s of selectedSubjects) {
      const found = packs[s].passages.find((p) => p.id === id);
      if (found) return found;
    }
    return undefined;
  },

  getPrediction: () => {
    const { selectedSubjects, packs, skillStates, mockAttempts, targetScore } = get();
    const map = new Map<SubjectCode, SubtopicMeta[]>();
    for (const s of selectedSubjects) {
      map.set(
        s,
        packs[s].subtopics.map((sub) => ({
          id: sub.id,
          subject: s,
          topic_id: sub.topic_id,
          name: sub.name,
          jamb_weight: sub.jamb_weight,
          prereqs: sub.prereqs,
        })),
      );
    }
    return predictUtmeScore(
      selectedSubjects,
      map,
      skillStates,
      mockAttempts,
      targetScore,
      Date.now(),
    );
  },

  getWeaknesses: () => {
    const subtopics = get().getAllSubtopics();
    return getWeaknessReport(subtopics, get().skillStates, Date.now());
  },

  getPacing: () => {
    const subtopics = new Map(
      get().getAllSubtopics().map((s) => [s.id, s]),
    );
    return computePacingMetrics(get().responses, subtopics);
  },

  getTodayMission: () => {
    const {
      selectedSubjects,
      packs,
      skillStates,
      responses,
      examDate,
      mockAttempts,
    } = get();

    const prescribedMinutes = get().getStudyPlan().recommendedMinutes;

    const subtopics = getSubtopicMetaList(selectedSubjects);
    const items: ItemMeta[] = selectedSubjects.flatMap((s) =>
      packs[s].items.map((item) => ({
        id: item.id,
        subtopic_id: item.subtopic_id,
        difficulty: item.difficulty,
        b: item.b,
        avg_time_s: item.avg_time_s,
        pool: item.pool,
      })),
    );

    const recentExposures = responses.map((r) => ({
      item_id: r.item_id,
      answered_at_ms: Date.parse(r.created_at),
    }));

    const lastActiveMs =
      responses.length > 0
        ? Date.parse(responses[responses.length - 1]!.created_at)
        : null;

    const lastMockMs =
      mockAttempts.length > 0 ? Date.parse(mockAttempts[0]!.submitted_at) : null;

    return generateDailyMission({
      selectedSubjects,
      subtopics,
      items,
      states: skillStates,
      recentExposures,
      dailyMinutes: prescribedMinutes,
      examDateMs: Date.parse(examDate),
      lastActiveMs,
      lastMockMs,
      nowMs: Date.now(),
    });
  },

  getStreakDays: () => {
    const dates = new Set(
      get().responses.map((r) => r.created_at.slice(0, 10)),
    );
    return Math.max(dates.size, get().responses.length > 0 ? 1 : 0);
  },
}));
