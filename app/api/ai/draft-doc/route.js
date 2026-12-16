import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { callAiJson, isAiConfigured } from "@/lib/ai";

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const topic = String(body.topic || "").trim();
    const category = String(body.category || "Spec").trim();

    if (topic.length < 5) {
      return NextResponse.json(
        { error: "Please enter a brief topic (at least 5 characters)." },
        { status: 400 }
      );
    }

    if (!isAiConfigured()) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "AI assistant is not configured yet. Add your AI API key in .env.local to draft documents.",
        },
        { status: 503 }
      );
    }

    const schema = {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        content: { type: "STRING" },
      },
      required: ["title", "content"],
    };

    const draft = await callAiJson({
      systemInstruction:
        "You are a thoughtful product lead writing a clean, structured internal workspace document in plain markdown (with ## headings and bullet points). Keep it practical, human, and concise.",
      prompt: `Category: ${category}\nTopic: ${topic}\n\nWrite a crisp document title and structured markdown body.`,
      schema,
    });

    return NextResponse.json({
      title: String(draft.title || topic).trim(),
      content: String(draft.content || "").trim(),
    });
  } catch (error) {
    console.error("Draft doc error:", error);
    return NextResponse.json(
      {
        code: error.code || "AI_ERROR",
        error: error.message || "Failed to draft document.",
      },
      { status: error.code === "MISSING_API_KEY" ? 503 : 500 }
    );
  }
}
