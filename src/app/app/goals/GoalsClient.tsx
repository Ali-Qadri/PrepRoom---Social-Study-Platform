"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { formatRelativeTime } from "@/lib/utils";
import { Plus, Trash2, Check, Pause, Play, Target } from "lucide-react";
import type { StudyGoal } from "@/lib/supabase/types";
import { Page, PageHeader, EmptyState } from "@/components/layout/Page";

type GoalStatus = "in_progress" | "completed" | "pending";
type Filter = "all" | GoalStatus;

interface GoalsClientProps {
  userId: string;
  initialGoals: StudyGoal[];
}

const STATUS_LABEL: Record<GoalStatus, string> = {
  in_progress: "In progress",
  pending: "Paused",
  completed: "Done",
};

export function GoalsClient({ userId, initialGoals }: GoalsClientProps) {
  const supabase = createClient();
  const [goals, setGoals] = useState<StudyGoal[]>(initialGoals);
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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
  const pct = goals.length ? Math.round((counts.completed / goals.length) * 100) : 0;

  const addGoal = async () => {
    const title = newTitle.trim();
    if (!title) return;
    setSaving(true);
    setError("");
    try {
      const { data, error: err } = await supabase
        .from("study_goals")
        .insert({ user_id: userId, title, status: "in_progress" })
        .select()
        .single();
      if (err) setError("Couldn't save that goal. Try again.");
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

  const TILES: { key: Filter; label: string; count: number; tile: string }[] = [
    { key: "all",         label: "Active",      count: counts.all,         tile: "var(--tile-lavender)" },
    { key: "in_progress", label: "In progress", count: counts.in_progress, tile: "var(--tile-butter)" },
    { key: "pending",     label: "Paused",      count: counts.pending,     tile: "var(--tile-peach)" },
    { key: "completed",   label: "Done",        count: counts.completed,   tile: "var(--tile-mint)" },
  ];

  return (
    <Page className="max-w-[920px]">
      <PageHeader
        title="Goals"
        description="What you want to finish, and how far you've got."
        actions={
          <button onClick={() => setAdding(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> New goal
          </button>
        }
      />

      {/* Filter tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6" role="group" aria-label="Filter goals">
        {TILES.map((t, i) => {
          const active = filter === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setFilter(t.key)}
              aria-pressed={active}
              className={`rise rise-${i + 1} tile text-left p-4 min-h-[104px] flex flex-col justify-between`}
              style={{
                backgroundColor: t.tile,
                boxShadow: active ? "0 0 0 2px var(--color-ink)" : "none",
                transition: "box-shadow var(--dur-micro), transform var(--dur-short) var(--ease-out)",
              }}
            >
              <span className="text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{t.label}</span>
              <span className="num font-semibold" style={{ fontSize: 30, lineHeight: 1 }}>{t.count}</span>
            </button>
          );
        })}
      </div>

      {goals.length > 0 && (
        <div className="rise rise-3 flex items-center gap-4 mb-8">
          <div className="bar flex-1" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Goals done">
            <span style={{ width: `${pct}%` }} />
          </div>
          <span className="text-[13px] num" style={{ color: "var(--color-text-secondary)" }}>
            {counts.completed} of {goals.length} done
          </span>
        </div>
      )}

      {/* Add goal inline */}
      <AnimatePresence>
        {adding && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="card p-4 mb-4 flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="new-goal" className="sr-only">New goal</label>
            <input
              id="new-goal"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addGoal();
                if (e.key === "Escape") { setAdding(false); setNewTitle(""); }
              }}
              placeholder="What do you want to finish?"
              className="input-base flex-1"
            />
            <div className="flex gap-2">
              <button onClick={() => { setAdding(false); setNewTitle(""); }} className="btn-ghost">Cancel</button>
              <button onClick={addGoal} disabled={!newTitle.trim() || saving} className="btn-primary">
                {saving ? "Adding" : "Add goal"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {error && <p role="alert" className="mb-4 text-[13px]" style={{ color: "var(--color-error)" }}>{error}</p>}

      {/* Goals */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Target className="w-5 h-5" />}
          title={filter === "completed" ? "Nothing finished yet" : goals.length === 0 ? "No goals yet" : "No goals here"}
          body={goals.length === 0 ? "Add one thing you want to finish this week. It shows up in every room you join." : undefined}
          action={filter !== "completed" ? (
            <button onClick={() => setAdding(true)} className="btn-primary"><Plus className="w-4 h-4" /> Add a goal</button>
          ) : undefined}
        />
      ) : (
        <ul className="card p-2">
          <AnimatePresence initial={false}>
            {filtered.map((goal) => (
              <GoalRow
                key={goal.id}
                goal={goal}
                onToggle={() => updateStatus(goal, goal.status === "completed" ? "in_progress" : "completed")}
                onPause={() => updateStatus(goal, "pending")}
                onResume={() => updateStatus(goal, "in_progress")}
                onDelete={() => deleteGoal(goal.id)}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Page>
  );
}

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
  const done = goal.status === "completed";
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ duration: 0.2 }}
      className="group flex items-center gap-4 px-3 min-h-[64px] rounded-[14px] hover-bg-row"
    >
      <button
        onClick={onToggle}
        role="checkbox"
        aria-checked={done}
        aria-label={done ? `Mark "${goal.title}" as not done` : `Mark "${goal.title}" as done`}
        className="w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full"
        style={{
          border: `1.5px solid ${done ? "var(--color-ink)" : "var(--color-border-hover)"}`,
          backgroundColor: done ? "var(--color-ink)" : "transparent",
          color: "var(--color-on-accent)",
          transition: "background-color var(--dur-micro), border-color var(--dur-micro)",
        }}
      >
        <AnimatePresence>
          {done && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 600, damping: 25 }}>
              <Check className="w-3.5 h-3.5" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <div className="flex-1 min-w-0">
        <p
          className="truncate font-medium"
          style={{
            color: done ? "var(--color-text-muted)" : "var(--color-text-primary)",
            textDecoration: done ? "line-through" : "none",
          }}
        >
          {goal.title}
        </p>
        <p className="text-[13px] mt-0.5" style={{ color: "var(--color-text-muted)" }}>
          Added {formatRelativeTime(goal.created_at)}
        </p>
      </div>

      <span
        className="tag hidden sm:inline-flex"
        style={{
          backgroundColor:
            goal.status === "in_progress" ? "var(--tile-butter)" : goal.status === "pending" ? "var(--tile-peach)" : "var(--tile-mint)",
          color: "var(--color-text-primary)",
        }}
      >
        {STATUS_LABEL[goal.status as GoalStatus]}
      </span>

      <div className="flex gap-1 flex-shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" style={{ transition: "opacity var(--dur-micro)" }}>
        {goal.status === "in_progress" && (
          <button onClick={onPause} className="icon-btn !w-9 !h-9" aria-label="Pause goal" title="Pause">
            <Pause className="w-3.5 h-3.5" />
          </button>
        )}
        {goal.status === "pending" && (
          <button onClick={onResume} className="icon-btn !w-9 !h-9" aria-label="Resume goal" title="Resume">
            <Play className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={onDelete}
          className="icon-btn !w-9 !h-9"
          style={{ color: "var(--color-destructive)" }}
          aria-label="Delete goal"
          title="Delete"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.li>
  );
}
