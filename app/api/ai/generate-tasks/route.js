import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { callAiJson, isAiConfigured } from "@/lib/ai";

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const projectDescription = String(body.projectDescription || "").trim();
    const projectName = String(body.projectName || "").trim();
    const rawCount = Number(body.taskCount) || 7;
    const taskCount = Math.min(Math.max(rawCount, 5), 10);

    if (projectDescription.length < 10) {
      return NextResponse.json(
        {
          error:
            "Please provide a project description of at least 10 characters.",
        },
        { status: 400 }
      );
    }

    if (!isAiConfigured()) {
      return NextResponse.json(
        {
          code: "MISSING_API_KEY",
          error:
            "AI assistant is not configured yet. Add your AI API key in .env.local to use task generation.",
        },
        { status: 503 }
      );
    }

    const schema = {
      type: "OBJECT",
      properties: {
        tasks: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              description: { type: "STRING" },
              priority: { type: "STRING", enum: ["Low", "Medium", "High"] },
              suggestedDaysFromNow: { type: "INTEGER" },
            },
            required: ["title", "description", "priority", "suggestedDaysFromNow"],
          },
        },
      },
      required: ["tasks"],
    };

    const result = await callAiJson({
      systemInstruction:
        "You are a seasoned product lead writing sprint tickets for your team. Write natural, human-sounding task titles and short practical descriptions tailored specifically to the user's project brief—avoid generic boilerplate like 'Set up repository and CI/CD' unless the brief explicitly asks for it. Use clear action verbs, plain everyday language, realistic priorities (Low, Medium, or High), and logical suggestedDaysFromNow (1 to 30).",
      prompt: `Project Name: ${projectName || "Untitled Project"}
Project Brief:
${projectDescription}

Draft exactly ${taskCount} realistic, team-ready tasks ordered from first step to launch.`,
      schema,
    });

    const today = new Date();
    const tasks = (Array.isArray(result.tasks) ? result.tasks : [])
      .slice(0, 10)
      .map((t) => {
        const days = Math.min(Math.max(Number(t.suggestedDaysFromNow) || 7, 1), 60);
        const due = new Date(today);
        due.setDate(due.getDate() + days);
        return {
          title: String(t.title || "Untitled task").trim(),
          description: String(t.description || "").trim(),
          priority: ["Low", "Medium", "High"].includes(t.priority)
            ? t.priority
            : "Medium",
          dueDate: due.toISOString().slice(0, 10),
        };
      });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("AI generate tasks error:", error);
    return NextResponse.json(
      {
        code: error.code || "AI_ERROR",
        error: error.message || "Failed to generate tasks. Please try again.",
      },
      { status: error.code === "MISSING_API_KEY" ? 503 : 500 }
    );
  }
}
