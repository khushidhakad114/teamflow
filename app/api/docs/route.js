import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { isValidObjectId } from "@/lib/serialize";
import Doc from "@/models/Doc";
import Project from "@/models/Project";

export async function GET(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const category = (searchParams.get("category") || "").trim();
  const search = (searchParams.get("search") || "").trim();

  await connectDB();

  const query = { workspaceId: auth.workspaceId };
  if (category && category !== "All") {
    query.category = category;
  }
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { content: { $regex: search, $options: "i" } },
    ];
  }

  const docs = await Doc.find(query)
    .populate("projectId", "name color")
    .sort({ pinned: -1, updatedAt: -1 })
    .lean();

  return NextResponse.json({ docs });
}

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const content = String(body.content || "");
    const category = ["Spec", "Meeting Note", "RFC", "Retro", "General"].includes(
      body.category
    )
      ? body.category
      : "General";
    const pinned = Boolean(body.pinned);

    if (title.length < 2) {
      return NextResponse.json(
        { error: "Document title must be at least 2 characters." },
        { status: 400 }
      );
    }

    await connectDB();

    let projectId = null;
    if (body.projectId && isValidObjectId(body.projectId)) {
      const proj = await Project.findOne({
        _id: body.projectId,
        workspaceId: auth.workspaceId,
      })
        .select("_id")
        .lean();
      if (proj) projectId = proj._id;
    }

    const doc = await Doc.create({
      workspaceId: auth.workspaceId,
      projectId,
      title,
      content,
      category,
      pinned,
      authorId: auth.user._id,
      authorName: auth.user.name,
    });

    const populated = await Doc.findById(doc._id)
      .populate("projectId", "name color")
      .lean();

    return NextResponse.json({ doc: populated }, { status: 201 });
  } catch (error) {
    console.error("Create doc error:", error);
    return NextResponse.json(
      { error: "Failed to create document." },
      { status: 500 }
    );
  }
}
