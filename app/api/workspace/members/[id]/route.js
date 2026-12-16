import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { isValidObjectId } from "@/lib/serialize";
import WorkspaceMember from "@/models/WorkspaceMember";
import Project from "@/models/Project";
import Task from "@/models/Task";

export async function DELETE(_request, { params }) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid member ID." }, { status: 400 });
  }

  await connectDB();

  const member = await WorkspaceMember.findOne({
    _id: id,
    workspaceId: auth.workspaceId,
  });

  if (!member) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  if (member.role === "owner") {
    return NextResponse.json(
      { error: "Cannot remove the workspace owner." },
      { status: 400 }
    );
  }

  await Task.updateMany(
    { workspaceId: auth.workspaceId, assigneeId: member._id },
    { $set: { assigneeId: null } }
  );

  await Project.updateMany(
    { workspaceId: auth.workspaceId },
    { $pull: { memberIds: member._id } }
  );

  await WorkspaceMember.deleteOne({ _id: member._id });

  return NextResponse.json({ success: true });
}
