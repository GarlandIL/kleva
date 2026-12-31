import type { CoursePathRecommendation } from "@kleva/engine";
import type { NigerianState } from "@kleva/content-schema";
import { SUBJECT_NAME_MAP } from "../data/catalog";

export interface GroundedAdviceResponse {
  source: "ai_grounded" | "deterministic";
  summary: string;
  courseNotes: Record<string, string>;
}

export async function fetchGroundedAdvisorNotes(params: {
  studentName?: string;
  stateOfOrigin?: NigerianState | null;
  budgetTier: string;
  calendarPriority: string;
  strongSubjects: readonly string[];
  recommendations: readonly CoursePathRecommendation[];
}): Promise<GroundedAdviceResponse> {
  const { recommendations } = params;
  const fallback: GroundedAdviceResponse = {
    source: "deterministic",
    summary:
      "Recommendations below are verified against 2025/2026 JAMB IBASS subject rules and Nigeria's 45% Merit / 35% Catchment / 20% ELDS quota policy.",
    courseNotes: {},
  };

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!supabaseUrl || !supabaseKey || typeof navigator !== "undefined" && !navigator.onLine) {
    return fallback;
  }

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${supabaseUrl}/functions/v1/advise-student`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        studentName: params.studentName,
        stateOfOrigin: params.stateOfOrigin,
        budgetTier: params.budgetTier,
        calendarPriority: params.calendarPriority,
        strongSubjects: params.strongSubjects.map(
          (s) => SUBJECT_NAME_MAP[s as keyof typeof SUBJECT_NAME_MAP] ?? s,
        ),
        candidates: recommendations.map((r) => ({
          courseName: r.course.name,
          tier: r.tier,
          subjects: r.suggestedSubjects.map((s) => SUBJECT_NAME_MAP[s] ?? s),
          schools: r.topInstitutions.map((inst) => ({
            name: inst.institution.short_name,
            quotaLabel: inst.quotaLabel,
            targetCutoff: inst.targetCutoff,
            screeningType: inst.institution.screening_type,
            specialNote: inst.specialConsideration ?? inst.olevelNote,
          })),
        })),
      }),
    });
    window.clearTimeout(timeout);

    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      source?: string;
      advice?: { summary?: string; courseNotes?: Record<string, string> } | null;
    };
    if (data.source === "ai_grounded" && data.advice?.summary) {
      return {
        source: "ai_grounded",
        summary: data.advice.summary,
        courseNotes: data.advice.courseNotes ?? {},
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
