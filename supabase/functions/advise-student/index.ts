// Grounded AI Academic Advisor Edge Function (Supabase / Deno)
// Receives verified IBASS-eligible options + student profile from the client,
// generates natural Nigerian-English reasoning grounded strictly in those facts.

interface AdvisePayload {
  studentName?: string;
  stateOfOrigin?: string | null;
  budgetTier?: string;
  calendarPriority?: string;
  strongSubjects?: string[];
  candidates: {
    courseName: string;
    tier: string;
    subjects: string[];
    schools: {
      name: string;
      quotaLabel: string;
      targetCutoff: number;
      screeningType: string;
      specialNote?: string | null;
    }[];
  }[];
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    const body = (await req.json()) as AdvisePayload;
    if (!apiKey || !Array.isArray(body.candidates) || body.candidates.length === 0) {
      return new Response(
        JSON.stringify({ source: "deterministic", advice: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const prompt = [
      "You are Kleva's Nigerian JAMB UTME Admissions Advisor. Speak warmly and directly in clear Nigerian English without em dashes.",
      "Do NOT invent cut-off marks, courses, or subject rules outside the verified JSON facts below.",
      "Explain concisely in 2-3 sentences why each recommended path fits the student's subject strengths, budget/calendar priorities, and catchment quota, plus one practical tip for Post-UTME screening.",
      "Return strict JSON: { \"summary\": string, \"courseNotes\": Record<string, string> } keyed by courseName.",
      JSON.stringify(body),
    ].join("\n\n");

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
      return new Response(
        JSON.stringify({ source: "deterministic", advice: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const geminiJson = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(text);

    return new Response(
      JSON.stringify({ source: "ai_grounded", advice: parsed }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  } catch {
    return new Response(
      JSON.stringify({ source: "deterministic", advice: null }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
});
