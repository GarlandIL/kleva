import type {
  EngineConfig,
  ItemPool,
  ResponseContext,
  SubjectCode,
  SubtopicId,
} from "@kleva/content-schema";

export type MasteryBand =
  | "not_started"
  | "weak"
  | "developing"
  | "strong"
  | "mastered";

export interface SkillState {
  subtopic_id: SubtopicId;
  theta: number;
  n: number;
  last_seen_ms: number | null;
  stability_days: number;
  inferred: boolean;
  needs_check: boolean;
}

export interface SubtopicMeta {
  id: SubtopicId;
  subject: SubjectCode;
  topic_id?: string;
  name?: string;
  jamb_weight: number;
  prereqs: SubtopicId[];
}

export interface ItemMeta {
  id: string;
  subtopic_id: SubtopicId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  b?: number;
  avg_time_s: number;
  pool?: ItemPool;
  total_responses?: number;
}

export interface EngineResponse {
  id: string;
  item_id: string;
  subtopic_id: SubtopicId;
  correct: boolean;
  idk: boolean;
  time_ms: number;
  context: ResponseContext;
  created_at: string;
}

export interface BehaviorFlags {
  luckyGuess: boolean;
  carelessSlip: boolean;
}

export interface ResponseUpdateResult {
  states: Map<SubtopicId, SkillState>;
  flags: BehaviorFlags;
  probabilityBefore: number;
  deltaTheta: number;
}

export interface MockScoreSnapshot {
  submitted_at: string;
  total_score: number;
  subject_scores: Partial<Record<SubjectCode, number>>;
}

export interface SubjectPrediction {
  subject: SubjectCode;
  model_score: number;
  blended_score: number;
}

export type OnTrackStatus = "on_track" | "close" | "behind";

export interface UtmePrediction {
  subjects: SubjectPrediction[];
  total_mid: number;
  total_low: number;
  total_high: number;
  margin: number;
  status: OnTrackStatus;
}

export type { EngineConfig, SubjectCode, SubtopicId };
