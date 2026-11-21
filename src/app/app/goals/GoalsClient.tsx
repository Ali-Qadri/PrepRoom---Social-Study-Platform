"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { formatRelativeTime } from "@/lib/utils";
import { Plus, Trash2 } from "lucide-react";
import type { StudyGoal } from "@/lib/supabase/types";

type GoalStatus = "in_progress" | "completed" | "pending";
type Filter = "all" | GoalStatus;

interface GoalsClientProps {
  userId: string;
  initialGoals: StudyGoal[];
}

const DUMMY_GOALS: StudyGoal[] = [
  { id: "d1", user_id: "", title: "Finish Chapter 5 — Organic Chemistry", status: "in_progress", created_at: new Date(Date.now() - 86400000 * 2).toISOString(), updated_at: new Date().toISOString() },
  { id: "d2", user_id: "", title: "Review calculus integration techniques", status: "in_progress", created_at: new Date(Date.now() - 86400000 * 3).toISOString(), updated_at: new Date().toISOString() },
  { id: "d3", user_id: "", title: "Complete 3 practice exams this week", status: "pending", created_at: new Date(Date.now() - 86400000 * 5).toISOString(), updated_at: new Date().toISOString() },
  { id: "d4", user_id: "", title: "Read 20 pages of research paper", status: "pending", created_at: new Date(Date.now() - 86400000 * 1).toISOString(), updated_at: new Date().toISOString() },
  { id: "d5", user_id: "", title: "Submit lab report draft", status: "completed", created_at: new Date(Date.now() - 86400000 * 7).toISOString(), updated_at: new Date().toISOString() },
  { id: "d6", user_id: "", title: "Memorize amino acid structures", status: "in_progress", created_at: new Date(Date.now() - 86400000 * 4).toISOString(), updated_at: new Date().toISOString() },
] as unknown as StudyGoal[];

export function GoalsClient({ userId, initialGoals }: GoalsClientProps) {
  const supabase = createClient();
  const displayInitial = initialGoals.length > 0 ? initialGoals : DUMMY_GOALS;
  const [goals, setGoals] = useState<StudyGoal[]>(displayInitial);
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const filtered = goals.filter((g) => {
    if (filter === "all") return g.status !== "completed";
    return g.status === filter;
  });

  const counts = {
    all: goals.filter((g) => g.status !== "completed").length,
    in_progress: goals.filter((g) => g.status === "in_progress").length,
    pending: goals.filter((g) => g.status === "pending").length,
    completed: goals.filter((g) => g.status === "completed").length,
  };

  const addGoal = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setSaving(true);
    try {
      const { data } = await supabase
        .from("study_goals")
        .insert({ user_id: userId, title, status: "in_progress" })
        .select()
        .single();
      if (data) {
        setGoals((prev) => [data as StudyGoal, ...prev]);
        setNewTitle("");
        setAdding(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (goal: StudyGoal, status: GoalStatus) => {
    const { data } = await supabase
      .from("study_goals")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", goal.id)
      .select()
      .single();
    if (data) setGoals((prev) => prev.map((g) => (g.id === goal.id ? (data as StudyGoal) : g)));
  };

  const deleteGoal = async (goalId: string) => {
    await supabase.from("study_goals").delete().eq("id", goalId);
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  const FILTERS: { key: Filter; label: string; count: number }[] = [
    { key: "all", label: "Active", count: counts.all },
    { key: "in_progress", label: "In Progress", count: counts.in_progress },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "completed", label: "Completed", count: counts.completed },
  ];

  return (
    <div
      className="max-w-2xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1
          className="font-semibold tracking-tight"
          style={{ fontSize: "var(--text-page)" }}
        >
          Goals
        </h1>
        <button
          onClick={() => setAdding(true)}
          className="btn-primary flex items-center gap-1.5"
          style={{
            padding: "5px 12px",
            fontSize: "var(--text-xs)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          New goal
        </button>
      </div>
      <p
        className="mb-6"
        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
      >
        Track what you want to accomplish
      </p>

      {/* Add goal inline */}
      <AnimatePresence>
        {adding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-4"
          >
            <div
              className="py-3 px-4"
              style={{
                borderBottom: "1px solid var(--color-accent-muted)",
                backgroundColor: "var(--color-hover-bg)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addGoal();
                  if (e.key === "Escape") { setAdding(false); setNewTitle(""); }
                }}
                placeholder="What do you want to accomplish?"
                className="w-full bg-transparent outline-none"
                style={{ fontSize: "var(--text-body)", color: "var(--color-text-primary)" }}
              />
              <div className="flex gap-2 mt-3">
                <button
                  onClick={addGoal}
                  disabled={!newTitle.trim() || saving}
                  className="btn-primary disabled:opacity-50"
                  style={{
                    padding: "4px 12px",
                    fontSize: "var(--text-xs)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  {saving ? "Adding…" : "Add"}
                </button>
                <button
                  onClick={() => { setAdding(false); setNewTitle(""); }}
                  className="btn-secondary"
                  style={{
                    padding: "4px 12px",
                    fontSize: "var(--text-xs)",
                    borderRadius: "var(--radius-sm)",
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter tabs — inline text */}
      <div
        className="flex items-center gap-1 mb-5 pb-3"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="px-2.5 py-1 transition-colors"
              style={{
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
                backgroundColor: active ? "var(--color-accent-muted)" : "transparent",
                color: active ? "var(--color-accent)" : "var(--color-text-secondary)",
                fontWeight: active ? 600 : 400,
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = "var(--color-hover-bg)";
              }}
              onMouseLeave={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              {f.label}
              <span className="ml-1" style={{ opacity: 0.6 }}>{f.count}</span>
            </button>
          );
        })}
      </div>

      {/* Goals list — divider-separated */}
      <AnimatePresence initial={false} mode="popLayout">
        {filtered.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16"
          >
            <p
              className="font-medium"
              style={{ fontSize: "var(--text-body)", color: "var(--color-text-secondary)" }}
            >
              No goals here
            </p>
            {filter === "all" && (
              <button
                onClick={() => setAdding(true)}
                className="btn-primary mt-4"
                style={{
                  padding: "5px 14px",
                  fontSize: "var(--text-xs)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                Add your first goal
              </button>
            )}
          </motion.div>
        ) : (
          filtered.map((goal) => (
            <GoalRow
              key={goal.id}
              goal={goal}
              onToggle={() =>
                updateStatus(goal, goal.status === "completed" ? "in_progress" : "completed")
              }
              onPause={() => updateStatus(goal, "pending")}
              onResume={() => updateStatus(goal, "in_progress")}
              onDelete={() => deleteGoal(goal.id)}
            />
          ))
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Goal row — divider separated, no card border ── */
function GoalRow({
  goal,
  onToggle,
  onPause,
  onResume,
  onDelete,
}: {
  goal: StudyGoal;
  onToggle: () => void;
  onPause: () => void;
  onResume: () => void;
  onDelete: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16, height: 0 }}
      transition={{ duration: 0.15 }}
      className="flex items-center gap-3 py-3 px-1"
      style={{
        borderBottom: "1px solid var(--color-border)",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Square checkbox */}
      <button
        onClick={onToggle}
        className="w-4 h-4 flex-shrink-0 flex items-center justify-center transition-colors"
        style={{
          borderRadius: "var(--radius-sm)",
          border: `1.5px solid ${goal.status === "completed" ? "var(--color-accent)" : "var(--color-border-hover)"}`,
          backgroundColor: goal.status === "completed" ? "var(--color-accent)" : "transparent",
        }}
      >
        {goal.status === "completed" && (
          <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
            <path d="M2 5L4 7L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <p
          className="truncate"
          style={{
            fontSize: "var(--text-body)",
            fontWeight: 500,
            color: goal.status === "completed" ? "var(--color-text-muted)" : "var(--color-text-primary)",
            textDecoration: goal.status === "completed" ? "line-through" : "none",
          }}
        >
          {goal.title}
        </p>
      </div>

      {/* Status label */}
      <span
        className="flex-shrink-0 capitalize"
        style={{
          fontSize: "var(--text-xs)",
          color: goal.status === "in_progress"
            ? "var(--color-accent)"
            : "var(--color-text-muted)",
        }}
      >
        {goal.status.replace("_", " ")}
      </span>

      {/* Time */}
      <span
        className="flex-shrink-0 hidden sm:block w-16 text-right"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
      >
        {formatRelativeTime(goal.created_at)}
      </span>

      {/* Actions — appear on hover */}
      <div
        className="flex gap-1 flex-shrink-0 transition-opacity"
        style={{ opacity: hovered ? 1 : 0, width: "72px", justifyContent: "flex-end" }}
      >
        {goal.status === "in_progress" && (
          <button
            onClick={onPause}
            className="px-2 py-0.5 transition-colors"
            style={{
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              color: "var(--color-text-muted)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-hover-bg)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            Pause
          </button>
        )}
        {goal.status === "pending" && (
          <button
            onClick={onResume}
            className="px-2 py-0.5 transition-colors"
            style={{
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
              color: "var(--color-accent)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-hover-bg)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          >
            Resume
          </button>
        )}
        <button
          onClick={onDelete}
          className="p-1 transition-colors"
          style={{
            borderRadius: "var(--radius-sm)",
            color: "var(--color-text-muted)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(239,68,68,0.08)";
            e.currentTarget.style.color = "#EF4444";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "transparent";
            e.currentTarget.style.color = "var(--color-text-muted)";
          }}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </motion.div>
  );
}
