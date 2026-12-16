import Activity from "@/models/Activity";

export async function logActivity({
  workspaceId,
  projectId = null,
  taskId = null,
  actorId,
  actorName,
  type,
  message,
}) {
  try {
    await Activity.create({
      workspaceId,
      projectId,
      taskId,
      actorId,
      actorName,
      type,
      message,
    });
  } catch (err) {
    console.error("Failed to record activity:", err);
  }
}
