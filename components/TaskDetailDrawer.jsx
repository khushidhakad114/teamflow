"use client";

import { useState } from "react";
import {
  CheckSquare,
  MessageSquare,
  Plus,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { Avatar, ErrorAlert, PriorityBadge } from "@/components/Badges";

function DrawerBody({ task, members = [], onClose, onUpdated }) {
  const [status, setStatus] = useState(task.status || "To Do");
  const [priority, setPriority] = useState(task.priority || "Medium");
  const [assigneeId, setAssigneeId] = useState(
    task.assigneeId?._id || task.assigneeId || ""
  );
  const [dueDate, setDueDate] = useState(
    task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : ""
  );
  const [subtasks, setSubtasks] = useState(task.subtasks || []);
  const [comments, setComments] = useState(task.comments || []);
  const [newSubtask, setNewSubtask] = useState("");
  const [newComment, setNewComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function patchTask(payload) {
    setError("");
    setSaving(true);
    try {
      const res = await fetch(`/api/tasks/${task._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update task.");
        return null;
      }
      setSubtasks(data.task.subtasks || []);
      setComments(data.task.comments || []);
      onUpdated(data.task);
      return data.task;
    } catch {
      setError("Network error while saving.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSubtask(e) {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    const updated = [...subtasks, { title: newSubtask.trim(), completed: false }];
    setNewSubtask("");
    await patchTask({ subtasks: updated });
  }

  async function handleToggleSubtask(index) {
    const updated = subtasks.map((s, i) =>
      i === index ? { ...s, completed: !s.completed } : s
    );
    await patchTask({ subtasks: updated });
  }

  async function handleRemoveSubtask(index) {
    const updated = subtasks.filter((_, i) => i !== index);
    await patchTask({ subtasks: updated });
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    const text = newComment.trim();
    setNewComment("");
    await patchTask({ addComment: text });
  }

  async function handleDeleteComment(commentId) {
    await patchTask({ deleteCommentId: commentId });
  }

  const doneSubtasks = subtasks.filter((s) => s.completed).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-950/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-zinc-200 bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 bg-[#F6F5F1] px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: task.projectId?.color || "#18181b" }}
            />
            <span className="font-medium text-zinc-700">
              {task.projectId?.name || "Task Details"}
            </span>
            {saving && <span className="text-zinc-400">• Saving...</span>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          <ErrorAlert message={error} onDismiss={() => setError("")} />

          <div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={priority} />
            </div>
            <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-zinc-950">
              {task.title}
            </h2>
            {task.description && (
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                {task.description}
              </p>
            )}
          </div>

          {/* Properties Grid */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-200/80 bg-[#FBFBFA] p-4">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => {
                  const val = e.target.value;
                  setStatus(val);
                  patchTask({ status: val });
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => {
                  const val = e.target.value;
                  setPriority(val);
                  patchTask({ priority: val });
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Assignee
              </label>
              <select
                value={assigneeId}
                onChange={(e) => {
                  const val = e.target.value;
                  setAssigneeId(val);
                  patchTask({ assigneeId: val || null });
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setDueDate(val);
                  patchTask({ dueDate: val || null });
                }}
                className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Subtasks Checklist */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Subtasks ({doneSubtasks}/{subtasks.length})
              </h3>
            </div>

            {subtasks.length > 0 && (
              <div className="space-y-1.5">
                {subtasks.map((s, idx) => (
                  <div
                    key={s._id || idx}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200/70 bg-[#FBFBFA] px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(idx)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs"
                    >
                      {s.completed ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-zinc-400" />
                      )}
                      <span
                        className={`truncate ${
                          s.completed
                            ? "text-zinc-400 line-through"
                            : "font-medium text-zinc-800"
                        }`}
                      >
                        {s.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSubtask(idx)}
                      className="rounded p-1 text-zinc-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddSubtask} className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a subtask..."
                className="flex-1 rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-[#F6F5F1] px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-200/70"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>
          </div>

          {/* Comments */}
          <div className="space-y-3 border-t border-zinc-100 pt-5">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-zinc-500" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Comments ({comments.length})
              </h3>
            </div>

            {comments.length === 0 ? (
              <p className="text-xs text-zinc-400">
                No comments yet. Leave an update for your team.
              </p>
            ) : (
              <div className="space-y-2.5">
                {comments.map((c) => (
                  <div
                    key={c._id}
                    className="rounded-lg border border-zinc-200/80 bg-[#FBFBFA] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Avatar
                          name={c.authorName}
                          color={c.authorColor}
                          size="sm"
                        />
                        <span className="text-xs font-semibold text-zinc-900">
                          {c.authorName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c._id)}
                        className="rounded p-1 text-zinc-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-zinc-700">
                      {c.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddComment} className="flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-lg border border-zinc-200 bg-[#FBFBFA] px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Send className="h-3 w-3" />
                Post
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TaskDetailDrawer({ task, members, onClose, onUpdated }) {
  if (!task) return null;
  return (
    <DrawerBody
      key={task._id}
      task={task}
      members={members}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}
