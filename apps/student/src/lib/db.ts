import Dexie, { type Table } from "dexie";
import type {
  ContentPack,
  NigerianState,
  ResponseEvent,
  SubjectCode,
} from "@kleva/content-schema";
import type { OLevelGrade } from "@kleva/engine";

export interface LocalProfile {
  id: "current";
  user_id: string | null;
  student_name?: string;
  target_course_id?: string | null;
  target_institution_ids?: string[];
  state_of_origin?: NigerianState | null;
  subjects: SubjectCode[];
  target_score: number;
  daily_minutes: number;
  constrained_daily_minutes?: number | null;
  exam_date: string;
  olevel_grades?: OLevelGrade[];
  updated_at: string;
}

export interface StoredResponseEvent extends ResponseEvent {
  synced: 0 | 1;
}

export interface StoredPack {
  subject: SubjectCode;
  version: number;
  downloaded_at: string;
  pack: ContentPack;
}

class KlevaLocalDB extends Dexie {
  profile!: Table<LocalProfile, "current">;
  responses!: Table<StoredResponseEvent, string>;
  packs!: Table<StoredPack, SubjectCode>;

  constructor() {
    super("kleva-local");
    this.version(1).stores({
      profile: "id",
      responses: "id, item_id, subtopic_id, created_at, synced",
      packs: "subject, version",
    });
  }
}

export const localDb = new KlevaLocalDB();
