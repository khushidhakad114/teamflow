import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { isValidObjectId } from "@/lib/serialize";
import Doc from "@/models/Doc";
import Project from "@/models/Project";

export async function PATCH(request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectDB();

    const doc = await Doc.findOne({
      _id: id,
      workspaceId: auth.workspaceId,
    });

    if (!doc) {
      return NextResponse.json({ error: "Document not found." }, { status: 404 });
    }

    if (typeof body.title === "string") {
      const trimmed = body.title.trim();
      if (trimmed.length < 2) {
        return NextResponse.json(
          { error: "Document title must be at least 2 characters." },
          { status: 400 }
        );
      }
      doc.title = trimmed;
    }

    if (typeof body.content === "string") {
      doc.content = body.content;
    }

    if (["Spec", "Meeting Note", "RFC", "Retro", "General"].includes(body.category)) {
      doc.category = body.category;
    }

    if (typeof body.pinned === "boolean") {
      doc.pinned = body.pinned;
    }

    if (body.projectId !== undefined) {
      if (!body.projectId) {
        doc.projectId = null;
      } else if (isValidObjectId(body.projectId)) {
        const proj = await Project.findOne({
          _id: body.projectId,
          workspaceId: auth.workspaceId,
        })
          .select("_id")
          .lean();
        doc.projectId = proj ? proj._id : null;
      }
    }

    await doc.save();

    const populated = await Doc.findById(doc._id)
      .populate("projectId", "name color")
      .lean();

    return NextResponse.json({ doc: populated });
  } catch (error) {
    console.error("Update doc error:", error);
    return NextResponse.json(
      { error: "Failed to update document." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid document ID." }, { status: 400 });
  }

  await connectDB();
  const deleted = await Doc.findOneAndDelete({
    _id: id,
    workspaceId: auth.workspaceId,
  });

  if (!deleted) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
