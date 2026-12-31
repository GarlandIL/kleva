// Dynamic Interactive Mini-Class Generator Edge Function (Supabase / Deno)
// Generates a 4-stage interactive JAMB UTME concept lesson validated on the client against InteractiveLessonSchema.

interface GenerateLessonPayload {
  subject: string;
  subjectName: string;
  subtopicId: string;
  subtopicName: string;
  topicName: string;
  weaknessReason?: string;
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
    const body = (await req.json()) as GenerateLessonPayload;
    if (!apiKey || !body.subtopicId || !body.subtopicName) {
      return new Response(
        JSON.stringify({ source: "local_fallback", lesson: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const prompt = [
      `Create an interactive 4-stage JAMB UTME mini-class for ${body.subjectName} (${body.topicName} - ${body.subtopicName}).`,
      "Write clear, direct Nigerian English. NEVER use em dashes. Use LaTeX $...$ for maths/chemical formulas.",
      "Return strict JSON matching:",
      "{ subtopic_id, subject, title, intuition, core_rule, guided_example: { prompt, steps: [{ title, explanation, check_prompt?, check_answer? }] }, checkpoint: { question, options: { A, B, C, D }, answer, hint }, speed_trick, common_traps: string[] }",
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
        JSON.stringify({ source: "local_fallback", lesson: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "null";
    return new Response(
      JSON.stringify({ source: "ai_generated", lesson: JSON.parse(text) }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  } catch {
    return new Response(
      JSON.stringify({ source: "local_fallback", lesson: null }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
});
