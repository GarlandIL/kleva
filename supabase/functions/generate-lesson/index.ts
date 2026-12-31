// Deep Multi-Chapter Interactive Lesson Generator Edge Function (Supabase / Deno)
// Generates structured LessonDocumentSchema chapters (concrete-first Nigerian-English pedagogy) validated by the client.

interface GenerateLessonPayload {
  subject: string;
  subjectName: string;
  subtopicId: string;
  subtopicName: string;
  topicName: string;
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
      `Design a deep, beginner-friendly JAMB UTME lesson for ${body.subjectName} (${body.topicName}: ${body.subtopicName}).`,
      "Pedagogical rules:",
      "- Teach as if sitting beside a confused SS3 student: build concrete examples BEFORE formulas, never dump multiple formulas in one line.",
      "- Clear direct Nigerian English. NEVER use em dashes. Use LaTeX $...$ for maths/science symbols.",
      "- Include 3 or 4 progressive chapters, at least 1 concrete_example and 1 interactive step_builder with targeted wrong-option feedback.",
      "Return strict JSON matching LessonDocumentSchema:",
      "{ subtopic_id, subject, title, subtitle, chapters: [{ id, heading, body, concrete_example?: { expression, breakdown }, step_builder?: { problem, blanks: [{ id, prompt, options, answer, feedback_by_option, correct_feedback }] } }], rules_recap: [{ label, formula_or_rule }], ready_check: [{ question, options: { A, B, C, D }, answer, hint, explanation }], speed_trick, ai_prompt_suggestions: string[] }",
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
