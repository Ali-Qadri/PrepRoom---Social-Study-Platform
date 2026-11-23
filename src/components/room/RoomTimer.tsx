"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getRemainingSeconds, formatTime } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Pause, Play, Coffee, SkipForward } from "lucide-react";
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
      const secs = getRemainingSeconds(session.ends_at ?? new Date().toISOString());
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

  const pausedOnBreak = isPaused && pausedFromRef.current === "break";

  const phaseTile =
    isFocus ? "var(--tile-lavender)" :
    isBreak || pausedOnBreak ? "var(--tile-butter)" :
    isPaused ? "var(--tile-peach)" :
    "var(--tile-stone)";

  const statusLabel =
    isFocus ? "Focusing" :
    isBreak ? "On a break" :
    isPaused ? (pausedOnBreak ? "Break paused" : "Paused") :
    "Ready when you are";

  const focusMin = session ? Math.round(session.duration_seconds / 60) : 0;
  const nextUp =
    isFocus ? `${BREAK_DURATION[focusMin] ?? 5} min break next` :
    isBreak ? "Session ends after the break" :
    null;

  return (
    <motion.section
      aria-label="Room timer"
      className="relative rounded-[28px] p-6 sm:p-8 flex flex-col min-h-[360px] overflow-hidden"
      animate={{ backgroundColor: phaseTile }}
      initial={false}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      style={{ backgroundColor: phaseTile }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="tag" style={{ height: 30, padding: "0 12px" }}>
          {isActive && (
            <motion.span
              aria-hidden="true"
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: "var(--color-ink)" }}
              animate={{ opacity: [1, 0.25, 1] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
          )}
          {statusLabel}
        </span>
        {nextUp && <span className="text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{nextUp}</span>}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center py-6">
        <p
          className="num font-semibold text-center select-none"
          style={{ fontSize: "clamp(72px, 12vw, 136px)", lineHeight: 1, letterSpacing: "-0.05em" }}
          aria-live="off"
          role="timer"
          aria-label={isCompleted ? "No session running" : `${formatTime(remaining)} remaining`}
        >
          {isCompleted ? "00:00" : formatTime(remaining)}
        </p>
        <div className="w-full max-w-[360px] mt-6 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-hover-bg-md)" }} aria-hidden="true">
          <motion.div
            className="h-full rounded-full origin-left"
            style={{ backgroundColor: "var(--color-ink)" }}
            animate={{ scaleX: isCompleted ? 0 : progress }}
            initial={false}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="w-full">
        {isOwnerOrMod && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={session?.status ?? "none"}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {isCompleted && (
                <>
                  <span className="w-full text-center text-[13px] mb-1" style={{ color: "var(--color-text-secondary)" }}>
                    Start a focus session for everyone
                  </span>
                  {FOCUS_DURATION.map((min) => (
                    <button key={min} onClick={() => startFocus(min)} disabled={isLoading} className="btn-primary" style={{ minWidth: 96 }}>
                      {min} min
                    </button>
                  ))}
                </>
              )}

              {isFocus && (
                <>
                  <button onClick={pauseTimer} disabled={isLoading} className="btn-primary" style={{ minWidth: 110 }}>
                    <Pause className="w-4 h-4" /> Pause
                  </button>
                  <button onClick={startBreak} disabled={isLoading} className="btn-secondary">
                    <Coffee className="w-4 h-4" /> Take a break
                  </button>
                  <button onClick={endSession} disabled={isLoading} className="btn-ghost" style={{ color: "var(--color-destructive)" }}>
                    End
                  </button>
                </>
              )}

              {isBreak && (
                <>
                  <button onClick={pauseTimer} disabled={isLoading} className="btn-primary" style={{ minWidth: 110 }}>
                    <Pause className="w-4 h-4" /> Pause
                  </button>
                  <button onClick={skipBreak} disabled={isLoading} className="btn-secondary">
                    <SkipForward className="w-4 h-4" /> Skip break
                  </button>
                </>
              )}

              {isPaused && (
                <>
                  <button onClick={resumeTimer} disabled={isLoading} className="btn-primary" style={{ minWidth: 140 }}>
                    <Play className="w-4 h-4" /> Resume {pausedOnBreak ? "break" : "focus"}
                  </button>
                  <button onClick={endSession} disabled={isLoading} className="btn-ghost" style={{ color: "var(--color-destructive)" }}>
                    End
                  </button>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {!isOwnerOrMod && isCompleted && (
          <p className="text-center text-sm" style={{ color: "var(--color-text-secondary)" }}>
            Waiting for the host to start a session
          </p>
        )}
      </div>
    </motion.section>
  );
}
