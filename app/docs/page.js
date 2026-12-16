"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  Pin,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { EmptyState, ErrorAlert, LoadingSkeleton } from "@/components/Badges";

const CATEGORIES = ["All", "Spec", "Meeting Note", "RFC", "Retro", "General"];

export default function DocsPage() {
  const [docs, setDocs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Editor state
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("General");
  const [projectId, setProjectId] = useState("");
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  // AI Draft state
  const [aiTopic, setAiTopic] = useState("");
  const [drafting, setDrafting] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  function loadDocIntoEditor(doc) {
    setSelectedId(doc._id);
    setTitle(doc.title || "");
    setContent(doc.content || "");
    setCategory(doc.category || "General");
    setProjectId(doc.projectId?._id || doc.projectId || "");
    setPinned(Boolean(doc.pinned));
    setSavedNotice("");
  }

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams();
        if (categoryFilter !== "All") params.set("category", categoryFilter);
        if (search.trim()) params.set("search", search.trim());

        const [dRes, pRes] = await Promise.all([
          fetch(`/api/docs?${params.toString()}`),
          fetch("/api/projects"),
        ]);
        if (!dRes.ok) throw new Error("Failed to load documents.");
        const [dJson, pJson] = await Promise.all([
          dRes.json(),
          pRes.ok ? pRes.json() : { projects: [] },
        ]);
        if (!active) return;
        const list = dJson.docs || [];
        setDocs(list);
        setProjects(pJson.projects || []);
        setSelectedId((prev) => {
          if (!prev && list.length > 0) {
            setTitle(list[0].title || "");
            setContent(list[0].content || "");
            setCategory(list[0].category || "General");
            setProjectId(list[0].projectId?._id || list[0].projectId || "");
            setPinned(Boolean(list[0].pinned));
            return list[0]._id;
          }
          return prev;
        });
        setError("");
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [categoryFilter, search, refreshTick]);

  function startNewDoc() {
    setSelectedId("new");
    setTitle("");
    setContent("");
    setCategory("Spec");
    setProjectId("");
    setPinned(false);
    setSavedNotice("");
  }

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    setSavedNotice("");
    setSaving(true);
    try {
      const isNew = !selectedId || selectedId === "new";
      const url = isNew ? "/api/docs" : `/api/docs/${selectedId}`;
      const method = isNew ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          category,
          projectId: projectId || null,
          pinned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save document.");
        return;
      }
      setSavedNotice("Saved");
      setRefreshTick((t) => t + 1);
      loadDocIntoEditor(data.doc);
    } catch {
      setError("Network error while saving document.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(docId) {
    if (!window.confirm("Delete this document?")) return;
    const res = await fetch(`/api/docs/${docId}`, { method: "DELETE" });
    if (res.ok) {
      const remaining = docs.filter((d) => d._id !== docId);
      setDocs(remaining);
      if (remaining.length > 0) loadDocIntoEditor(remaining[0]);
      else startNewDoc();
    }
  }

  async function handleAiDraft() {
    if (!aiTopic.trim()) return;
    setError("");
    setDrafting(true);
    try {
      const res = await fetch("/api/ai/draft-doc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: aiTopic, category }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to draft document.");
        return;
      }
      setSelectedId(selectedId || "new");
      setTitle(data.title);
      setContent(data.content);
      setAiTopic("");
    } catch {
      setError("Could not reach the AI assistant right now.");
    } finally {
      setDrafting(false);
    }
  }

  return (
    <AppShell
      title="Team Docs"
      subtitle="Write project specs, sprint notes, and retrospectives in one place"
      actions={
        <button
          type="button"
          onClick={startNewDoc}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New Doc
        </button>
      }
    >
      <div className="space-y-4">
        <ErrorAlert message={error} onDismiss={() => setError("")} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Doc List */}
          <div className="space-y-3 rounded-xl border border-zinc-200/90 bg-white p-4 lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search docs..."
                className="w-full rounded-lg border border-zinc-200 bg-[#FBFBFA] py-1.5 pl-8 pr-3 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategoryFilter(c)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    categoryFilter === c
                      ? "bg-zinc-900 text-white"
                      : "bg-[#F6F5F1] text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading ? (
              <LoadingSkeleton rows={3} />
            ) : docs.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No docs yet"
                description="Create a spec or meeting note to share context with your team."
              />
            ) : (
              <div className="space-y-1.5">
                {docs.map((doc) => (
                  <button
                    key={doc._id}
                    type="button"
                    onClick={() => loadDocIntoEditor(doc)}
                    className={`block w-full rounded-lg border p-3 text-left transition ${
                      selectedId === doc._id
                        ? "border-zinc-900 bg-[#F6F5F1]"
                        : "border-zinc-200/70 bg-white hover:border-zinc-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 ring-1 ring-zinc-200">
                        {doc.category}
                      </span>
                      {doc.pinned && (
                        <Pin className="h-3 w-3 text-rose-500" />
                      )}
                    </div>
                    <p className="mt-1.5 truncate text-sm font-medium text-zinc-900">
                      {doc.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      {doc.authorName}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Editor */}
          <form
            onSubmit={handleSave}
            className="flex flex-col space-y-4 rounded-xl border border-zinc-200/90 bg-white p-6 lg:col-span-8"
          >
            {/* AI Draft Bar */}
            <div className="flex flex-col gap-2 rounded-lg border border-zinc-200/80 bg-[#F6F5F1] p-3 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-rose-500" />
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Ask AI to draft a spec or meeting note (e.g., Q3 Launch Checklist)..."
                  className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAiDraft}
                disabled={drafting || !aiTopic.trim()}
                className="shrink-0 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-zinc-900 shadow-2xs ring-1 ring-zinc-200 hover:bg-zinc-50 disabled:opacity-50"
              >
                {drafting ? "Drafting..." : "Draft with AI"}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-2.5 py-1 text-xs font-medium text-zinc-700 focus:outline-none"
                >
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-[#FBFBFA] px-2.5 py-1 text-xs font-medium text-zinc-700 focus:outline-none"
                >
                  <option value="">No linked project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPinned((p) => !p)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    pinned
                      ? "border-rose-200 bg-rose-50 text-rose-700"
                      : "border-zinc-200 bg-white text-zinc-600"
                  }`}
                >
                  <Pin className="h-3 w-3" />
                  {pinned ? "Pinned" : "Pin"}
                </button>
              </div>

              <div className="flex items-center gap-2">
                {savedNotice && (
                  <span className="text-xs font-medium text-emerald-700">
                    {savedNotice}
                  </span>
                )}
                {selectedId && selectedId !== "new" && (
                  <button
                    type="button"
                    onClick={() => handleDelete(selectedId)}
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    title="Delete document"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save Doc"}
                </button>
              </div>
            </div>

            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Untitled Document"
              className="w-full text-xl font-semibold tracking-tight text-zinc-950 placeholder:text-zinc-300 focus:outline-none"
            />

            <textarea
              rows={15}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write notes, specs, decisions, and action items..."
              className="w-full flex-1 resize-y rounded-lg border border-zinc-200/70 bg-[#FBFBFA] p-4 font-sans text-sm leading-relaxed text-zinc-800 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </form>
        </div>
      </div>
    </AppShell>
  );
}
