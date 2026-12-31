// Contextual AI Tutor Edge Function (Supabase / Deno)
// Answers a student's specific doubt inside /learn/:subtopicId using the lesson context and clear Nigerian-English coaching.

interface TutorChatPayload {
  subjectName: string;
  subtopicName: string;
  activeChapterHeading?: string;
  lessonContext?: string;
  question: string;
  history?: { role: "student" | "tutor"; text: string }[];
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
    const body = (await req.json()) as TutorChatPayload;
    if (!apiKey || !body.question?.trim()) {
      return new Response(
        JSON.stringify({ source: "local_fallback", reply: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const prompt = [
      `You are Kleva's private Nigerian JAMB UTME tutor helping a student learn ${body.subjectName} (${body.subtopicName}).`,
      body.activeChapterHeading ? `Current section: ${body.activeChapterHeading}.` : "",
      body.lessonContext ? `Lesson rules covered:\n${body.lessonContext}` : "",
      "Teaching principles:",
      "1. Never dump walls of jargon. Start with concrete numbers or everyday analogies first.",
      "2. Keep your answer direct, warm, respectful, and under 160 words unless walking through a multi-step equation.",
      "3. Use $...$ for inline KaTeX math. NEVER use em dashes.",
      body.history?.length
        ? `Previous messages:\n${body.history.map((h) => `${h.role}: ${h.text}`).join("\n")}`
        : "",
      `Student question: ${body.question}`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      },
    );

    if (!res.ok) {
      return new Response(
        JSON.stringify({ source: "local_fallback", reply: null }),
        { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
      );
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;

    return new Response(
      JSON.stringify({
        source: reply ? "ai_tutor" : "local_fallback",
        reply: reply ? reply.replace(/\u2014/g, ", ") : null,
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  } catch {
    return new Response(
      JSON.stringify({ source: "local_fallback", reply: null }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } },
    );
  }
});
