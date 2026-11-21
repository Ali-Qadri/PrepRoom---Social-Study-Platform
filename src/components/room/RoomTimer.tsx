"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getRemainingSeconds, formatTime } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { Room, StudySession } from "@/lib/supabase/types";

interface RoomTimerProps {
  room: Room;
  session: StudySession | null;
  userRole: "owner" | "moderator" | "member";
  onSessionUpdate: (session: StudySession) => void;
}

const FOCUS_DURATION = [25, 50, 90];
const BREAK_DURATION = { 25: 5, 50: 10, 90: 15 } as Record<number, number>;

export function RoomTimer({ room, session, userRole, onSessionUpdate }: RoomTimerProps) {
  const supabase = createClient();
  const [remaining, setRemaining] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(false);
  const isOwnerOrMod = userRole === "owner" || userRole === "moderator";

  // Track what status was before pause so we can resume correctly
  const pausedFromRef = useRef<"focus" | "break">("focus");
  // Track the original focus duration so break doesn't overwrite it
  const focusDurationRef = useRef<number>(0);

  // Keep focusDurationRef in sync
  useEffect(() => {
    if (session?.status === "focus") {
      focusDurationRef.current = session.duration_seconds;
    }
  }, [session?.status, session?.duration_seconds]);

  // Track what we paused from
  useEffect(() => {
    if (session && session.status !== "paused" && session.status !== "completed") {
      pausedFromRef.current = session.status as "focus" | "break";
    }
  }, [session?.status]);

  // Tick the timer
  useEffect(() => {
    if (!session || session.status === "completed") {
      return;
    }

    if (session.status === "paused") {
      if (session.remaining_seconds != null) {
        setRemaining(session.remaining_seconds);
      }
      return;
    }

    const update = () => {
      const secs = getRemainingSeconds(session.ends_at);
      setRemaining(Math.max(0, secs));
      if (secs <= 0) {
        handleTimerComplete();
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const handleTimerComplete = useCallback(async () => {
    if (!session) return;

    if (session.status === "focus") {
      // Focus ended → auto-start break
      const focusMin = Math.round(session.duration_seconds / 60);
      const breakMin = BREAK_DURATION[focusMin] ?? 5;
      const now = new Date();
      const endsAt = new Date(now.getTime() + breakMin * 60 * 1000);

      const { data: updated } = await supabase
        .from("study_sessions")
        .update({
          status: "break",
          ends_at: endsAt.toISOString(),
          // Keep original duration_seconds so we know the focus length
        })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } else {
      // Break ended → session complete
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
        })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    }
  }, [session, supabase, onSessionUpdate]);

  const startFocus = async (durationMinutes: number) => {
    setIsLoading(true);
    try {
      const now = new Date();
      const endsAt = new Date(now.getTime() + durationMinutes * 60 * 1000);

      // End any existing session
      if (session && session.status !== "completed") {
        await supabase
          .from("study_sessions")
          .update({ status: "completed", completed_at: now.toISOString() })
          .eq("id", session.id);
      }

      const { data: newSession } = await supabase
        .from("study_sessions")
        .insert({
          room_id: room.id,
          status: "focus",
          duration_seconds: durationMinutes * 60,
          started_at: now.toISOString(),
          ends_at: endsAt.toISOString(),
        })
        .select()
        .single();

      if (newSession) {
        focusDurationRef.current = durationMinutes * 60;
        onSessionUpdate(newSession as StudySession);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const startBreak = async () => {
    if (!session) return;
    setIsLoading(true);
    try {
      const focusMin = Math.round(session.duration_seconds / 60);
      const breakMin = BREAK_DURATION[focusMin] ?? 5;
      const now = new Date();
      const endsAt = new Date(now.getTime() + breakMin * 60 * 1000);

      // DON'T overwrite duration_seconds — keep the original focus duration
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({
          status: "break",
          ends_at: endsAt.toISOString(),
        })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } finally {
      setIsLoading(false);
    }
  };

  const skipBreak = async () => {
    if (!session) return;
    setIsLoading(true);
    try {
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } finally {
      setIsLoading(false);
    }
  };

  const pauseTimer = async () => {
    if (!session) return;
    setIsLoading(true);
    // Remember what phase we're pausing from
    pausedFromRef.current = session.status as "focus" | "break";
    try {
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({
          status: "paused",
          remaining_seconds: remaining,
        })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } finally {
      setIsLoading(false);
    }
  };

  const resumeTimer = async () => {
    if (!session || session.remaining_seconds == null) return;
    setIsLoading(true);
    try {
      const endsAt = new Date(Date.now() + session.remaining_seconds * 1000);
      // Resume back to whatever status we paused from
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({
          status: pausedFromRef.current,
          ends_at: endsAt.toISOString(),
          remaining_seconds: null,
        })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } finally {
      setIsLoading(false);
    }
  };

  const endSession = async () => {
    if (!session) return;
    setIsLoading(true);
    try {
      const { data: updated } = await supabase
        .from("study_sessions")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", session.id)
        .select()
        .single();

      if (updated) onSessionUpdate(updated as StudySession);
    } finally {
      setIsLoading(false);
    }
  };

  const isFocus = session?.status === "focus";
  const isBreak = session?.status === "break";
  const isActive = isFocus || isBreak;
  const isPaused = session?.status === "paused";
  const isCompleted = !session || session.status === "completed";

  // For progress ring: use the correct duration for the current phase
  const getPhaseTotal = () => {
    if (!session) return 0;
    if (isFocus) return session.duration_seconds;
    if (isBreak) {
      const focusMin = Math.round(session.duration_seconds / 60);
      return (BREAK_DURATION[focusMin] ?? 5) * 60;
    }
    if (isPaused) {
      // When paused, use the phase we paused from
      if (pausedFromRef.current === "break") {
        const focusMin = Math.round(session.duration_seconds / 60);
        return (BREAK_DURATION[focusMin] ?? 5) * 60;
      }
      return session.duration_seconds;
    }
    return session.duration_seconds;
  };

  const totalSeconds = getPhaseTotal();
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, 1 - remaining / totalSeconds)) : 0;

  const circumference = 2 * Math.PI * 88;
  const strokeDashoffset = circumference * (1 - progress);

  const statusColor =
    isBreak ? "#C4A46D" :
    (isPaused && pausedFromRef.current === "break") ? "#C4A46D" :
    isFocus ? "#7181A4" :
    "var(--color-text-muted)";

  const statusLabel =
    isFocus ? "Focus" :
    isBreak ? "Break" :
    isPaused ? (pausedFromRef.current === "break" ? "Break · Paused" : "Paused") :
    "Ready";

  return (
    <div className="p-5" style={{ borderBottom: "1px solid var(--color-border)" }}>
      {/* Timer ring */}
      <div className="flex flex-col items-center py-4">
        <div className="relative w-48 h-48">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200">
            <circle
              cx="100" cy="100" r="88"
              fill="none"
              stroke="var(--color-hover-bg-md)"
              strokeWidth="8"
            />
            <motion.circle
              cx="100" cy="100" r="88"
              fill="none"
              stroke={statusColor}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              animate={{ strokeDashoffset }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              <motion.span
                key={remaining}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className="text-4xl font-bold text-text-primary tabular-nums"
              >
                {isCompleted ? "--:--" : formatTime(remaining)}
              </motion.span>
            </AnimatePresence>
            <span
              className="text-xs font-semibold uppercase tracking-widest mt-1"
              style={{ color: statusColor }}
            >
              {statusLabel}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-5 w-full space-y-2">
          {isOwnerOrMod && (
            <>
              {isCompleted && (
                <div className="space-y-2">
                  <p className="section-label text-center mb-3">Start a session</p>
                  <div className="flex gap-2">
                    {FOCUS_DURATION.map((min) => (
                      <button
                        key={min}
                        onClick={() => startFocus(min)}
                        disabled={isLoading}
                        className="flex-1 py-2 text-sm font-medium rounded-lg text-text-secondary hover:text-text-primary transition-colors disabled:opacity-50 hover-bg-row"
                        style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                      >
                        {min}m
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Focus phase controls */}
              {isFocus && (
                <div className="flex gap-2">
                  <button
                    onClick={pauseTimer}
                    disabled={isLoading}
                    className="flex-1 py-2.5 text-sm font-medium rounded-lg text-text-secondary transition-colors disabled:opacity-50 hover-bg-row"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    Pause
                  </button>
                  <button
                    onClick={startBreak}
                    disabled={isLoading}
                    className="flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 hover-bg-row"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)", color: "#C4A46D" }}
                  >
                    Break
                  </button>
                  <button
                    onClick={endSession}
                    disabled={isLoading}
                    className="px-3 py-2.5 text-sm font-medium rounded-lg text-text-muted hover:text-red-400 transition-colors disabled:opacity-50"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    End
                  </button>
                </div>
              )}

              {/* Break phase controls */}
              {isBreak && (
                <div className="flex gap-2">
                  <button
                    onClick={pauseTimer}
                    disabled={isLoading}
                    className="flex-1 py-2.5 text-sm font-medium rounded-lg text-text-secondary transition-colors disabled:opacity-50 hover-bg-row"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    Pause
                  </button>
                  <button
                    onClick={skipBreak}
                    disabled={isLoading}
                    className="flex-1 py-2.5 text-sm font-medium rounded-lg text-text-muted hover:text-text-secondary transition-colors disabled:opacity-50"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    Skip Break
                  </button>
                </div>
              )}

              {/* Paused controls */}
              {isPaused && (
                <div className="flex gap-2">
                  <button
                    onClick={resumeTimer}
                    disabled={isLoading}
                    className="flex-1 py-2.5 text-sm font-semibold rounded-lg text-white transition-colors disabled:opacity-50"
                    style={{ backgroundColor: pausedFromRef.current === "break" ? "#C4A46D" : "#7181A4" }}
                  >
                    Resume {pausedFromRef.current === "break" ? "Break" : "Focus"}
                  </button>
                  <button
                    onClick={endSession}
                    disabled={isLoading}
                    className="px-3 py-2.5 text-sm font-medium rounded-lg text-text-muted hover:text-red-400 transition-colors disabled:opacity-50"
                    style={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }}
                  >
                    End
                  </button>
                </div>
              )}
            </>
          )}

          {!isOwnerOrMod && isCompleted && (
            <p className="text-center text-text-muted text-sm py-2">
              Waiting for host to start a session
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
