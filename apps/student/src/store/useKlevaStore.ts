import { create } from "zustand";
import type {
  ContentPack,
  Item,
  OptionKey,
  Passage,
  ResponseContext,
  SubjectCode,
  SubtopicId,
} from "@kleva/content-schema";
import {
  DEFAULT_ENGINE_CONFIG,
  generateDailyMission,
  getWeaknessReport,
  predictUtmeScore,
  replayEvents,
  type DailyMission,
  type ItemMeta,
  type MockScoreSnapshot,
  type SkillState,
  type SubtopicMeta,
  type UtmePrediction,
  type WeaknessInsight,
} from "@kleva/engine";
import { STARTER_PACKS, getSubtopicMetaList } from "../data/starterPacks";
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
  selectedSubjects: SubjectCode[];
  targetScore: number;
  dailyMinutes: number;
  examDate: string;
  packs: Record<SubjectCode, ContentPack>;
  responses: StoredResponseEvent[];
  mockAttempts: MockScoreSnapshot[];
  reports: LocalReport[];
  skillStates: Map<SubtopicId, SkillState>;
  diagnosedSubjects: SubjectCode[];

  initialize: () => Promise<void>;
  saveSetup: (
    subjects: SubjectCode[],
    targetScore: number,
    dailyMinutes: number,
    examDate?: string,
  ) => Promise<void>;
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

  getAllSubtopics: () => SubtopicMeta[];
  getAllItems: () => Item[];
  getPassageById: (id: string | null) => Passage | undefined;
  getPrediction: () => UtmePrediction;
  getWeaknesses: () => WeaknessInsight[];
  getTodayMission: () => DailyMission;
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
  selectedSubjects: ["ENG", "MTH", "CHM", "PHY"],
  targetScore: 260,
  dailyMinutes: 30,
  examDate: DEFAULT_EXAM_DATE,
  packs: STARTER_PACKS,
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

      const subjects = profile?.subjects ?? ["ENG", "MTH", "CHM", "PHY"];
      const packs = STARTER_PACKS;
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
        selectedSubjects: subjects,
        targetScore: profile?.target_score ?? 260,
        dailyMinutes: profile?.daily_minutes ?? 30,
        examDate: profile?.exam_date ?? DEFAULT_EXAM_DATE,
        responses,
        skillStates,
        mockAttempts,
        diagnosedSubjects: Array.from(diagnosedSet),
      });
    } catch {
      set({ initialized: true });
    }
  },

  saveSetup: async (subjects, targetScore, dailyMinutes, examDate = DEFAULT_EXAM_DATE) => {
    const nowIso = new Date().toISOString();
    try {
      await localDb.profile.put({
        id: "current",
        user_id: null,
        subjects,
        target_score: targetScore,
        daily_minutes: dailyMinutes,
        exam_date: examDate,
        updated_at: nowIso,
      });
    } catch {
      // IndexedDB unavailable in private browsing fallback
    }
    const { responses, packs } = get();
    set({
      hasCompletedSetup: true,
      selectedSubjects: subjects,
      targetScore,
      dailyMinutes,
      examDate,
      skillStates: computeSkillStates(responses, subjects, packs),
    });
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

  getAllSubtopics: () => getSubtopicMetaList(get().selectedSubjects),

  getAllItems: () => {
    const { selectedSubjects, packs } = get();
    return selectedSubjects.flatMap((s) => packs[s].items);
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

  getTodayMission: () => {
    const {
      selectedSubjects,
      packs,
      skillStates,
      responses,
      dailyMinutes,
      examDate,
      mockAttempts,
    } = get();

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
      dailyMinutes,
      examDateMs: Date.parse(examDate),
      lastActiveMs,
      lastMockMs,
      nowMs: Date.now(),
    });
  },
}));
