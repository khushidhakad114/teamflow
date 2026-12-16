import mongoose from "mongoose";

const WorkspaceMemberSchema = new mongoose.Schema(
  {
    workspaceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: {
      type: String,
      enum: ["owner", "admin", "member"],
      default: "member",
    },
    jobTitle: { type: String, default: "Team Member", trim: true },
    avatarColor: { type: String, default: "#6366f1" },
    status: {
      type: String,
      enum: ["active", "invited"],
      default: "active",
    },
  },
  { timestamps: true }
);

WorkspaceMemberSchema.index({ workspaceId: 1, email: 1 }, { unique: true });

export default mongoose.models.WorkspaceMember ||
  mongoose.model("WorkspaceMember", WorkspaceMemberSchema);
