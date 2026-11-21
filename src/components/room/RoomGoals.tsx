"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import type { StudyGoal } from "@/lib/supabase/types";

interface RoomGoalsProps {
  userId: string;
  initialGoal: StudyGoal | null;
}

export function RoomGoals({ userId, initialGoal }: RoomGoalsProps) {
  const supabase = createClient();
  const [goals, setGoals] = useState<StudyGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchGoals = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("study_goals")
        .select("*")
        .eq("user_id", userId)
        .in("status", ["pending", "in_progress"])
        .order("created_at", { ascending: false });
      setGoals((data as StudyGoal[]) ?? []);
      setLoading(false);
    };
    fetchGoals();
  }, [userId, supabase]);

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

  const toggleComplete = async (goal: StudyGoal) => {
    const newStatus = goal.status === "completed" ? "in_progress" : "completed";
    const { data } = await supabase
      .from("study_goals")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", goal.id)
      .select()
      .single();
    if (data) {
      if (newStatus === "completed") {
        // Remove after short delay
        setTimeout(() => {
          setGoals((prev) => prev.filter((g) => g.id !== goal.id));
        }, 800);
        setGoals((prev) => prev.map((g) => (g.id === goal.id ? { ...g, status: "completed" } : g)));
      } else {
        setGoals((prev) => prev.map((g) => (g.id === goal.id ? (data as StudyGoal) : g)));
      }
    }
  };

  const deleteGoal = async (goalId: string) => {
    await supabase.from("study_goals").delete().eq("id", goalId);
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
  };

  return (
    <div className="flex flex-col h-full">
      <div
        className="p-4 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <div>
          <p className="text-sm font-semibold text-text-primary">Session Goals</p>
          <p className="text-xs text-text-muted mt-0.5">{goals.length} active</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="text-xs font-medium transition-colors"
          style={{ color: "var(--color-goals)" }}
        >
          + Add goal
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {/* Add goal form */}
        <AnimatePresence>
          {adding && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div
                className="rounded-xl p-3 mb-3"
                style={{
                  background: "var(--color-card)",
                  border: "1px solid var(--color-border)",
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
                  className="w-full bg-transparent text-sm text-text-primary placeholder-text-muted outline-none"
                />
                <div className="flex gap-2 mt-3">
                  <button
                    onClick={addGoal}
                    disabled={!newTitle.trim() || saving}
                    className="flex-1 py-1.5 text-xs font-semibold rounded-lg text-white disabled:opacity-50 transition-colors"
                    style={{ backgroundColor: "var(--color-goals)" }}
                  >
                    Add
                  </button>
                  <button
                    onClick={() => { setAdding(false); setNewTitle(""); }}
                    className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-elevated text-text-secondary hover:text-text-primary transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl skeleton" />
            ))}
          </div>
        )}

        {!loading && goals.length === 0 && !adding && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="text-3xl mb-3">🎯</span>
            <p className="text-text-secondary text-sm font-medium">No active goals</p>
            <p className="text-text-muted text-xs mt-1">
              Set a goal to stay focused
            </p>
            <button
              onClick={() => setAdding(true)}
              className="mt-4 btn-primary text-xs py-2 px-4"
            >
              Add first goal
            </button>
          </div>
        )}

        <AnimatePresence initial={false}>
          {goals.map((goal) => (
            <motion.div
              key={goal.id}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: goal.status === "completed" ? 0.4 : 1, x: 0 }}
              exit={{ opacity: 0, x: 10, height: 0 }}
              transition={{ duration: 0.2 }}
              className="group flex items-start gap-3 p-3 rounded-xl transition-colors"
              style={{
                background: "var(--color-card)",
                border: "1px solid var(--color-border)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--color-border-hover)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
            >
              <button
                onClick={() => toggleComplete(goal)}
                className="mt-0.5 w-4 h-4 rounded-full border-2 shrink-0 transition-colors"
                style={goal.status === "completed"
                  ? { backgroundColor: "var(--color-goals)", borderColor: "var(--color-goals)" }
                  : { borderColor: "var(--color-border-hover)" }
                }
              >
                {goal.status === "completed" && (
                  <svg className="w-full h-full text-white p-0.5" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
              <span className={`flex-1 text-sm ${
                goal.status === "completed"
                  ? "line-through text-text-muted"
                  : "text-text-primary"
              }`}>
                {goal.title}
              </span>
              <button
                onClick={() => deleteGoal(goal.id)}
                className="opacity-0 group-hover:opacity-100 text-text-muted transition-opacity text-sm leading-none"
                style={{ }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-destructive)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "")}
              >
                ×
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
