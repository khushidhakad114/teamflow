import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Doc from "@/models/Doc";

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();

  await connectDB();

  const regex = q ? { $regex: q, $options: "i" } : null;

  const [projects, tasks, docs] = await Promise.all([
    Project.find({
      workspaceId: auth.workspaceId,
      ...(regex ? { name: regex } : {}),
    })
      .select("name status color")
      .limit(5)
      .lean(),
    Task.find({
      workspaceId: auth.workspaceId,
      ...(regex ? { title: regex } : {}),
    })
      .populate("projectId", "name color")
      .select("title status priority projectId")
      .limit(6)
      .lean(),
    Doc.find({
      workspaceId: auth.workspaceId,
      ...(regex ? { title: regex } : {}),
    })
      .select("title category")
      .limit(5)
      .lean(),
  ]);

  return NextResponse.json({ projects, tasks, docs });
}
