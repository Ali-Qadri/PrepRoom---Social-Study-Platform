"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronRight, ChevronLeft, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getAvatarUrl, STUDY_INTERESTS } from "@/lib/utils";

const TIMEZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Moscow",
  "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata", "Asia/Bangkok", "Asia/Shanghai",
  "Asia/Tokyo", "Asia/Seoul", "Australia/Sydney", "Pacific/Auckland",
];

const FOCUS_OPTIONS = [
  { label: "25 min", value: 25, desc: "Classic Pomodoro" },
  { label: "50 min", value: 50, desc: "Deep work" },
  { label: "90 min", value: 90, desc: "Flow state" },
];

const AVATAR_SEEDS = [
  "alex", "priya", "carlos", "emily", "marcus", "sara",
  "jordan", "luna", "felix", "zara", "oliver", "maya",
];

const STUDY_STYLES = [
  { key: "night-owl",  emoji: "🦉", label: "Night Owl",      desc: "Best after 9pm, library at midnight" },
  { key: "early-bird", emoji: "🌅", label: "Early Bird",     desc: "Up at 6am, done before noon" },
  { key: "sprinter",   emoji: "⚡", label: "Sprint Runner",  desc: "Short bursts, big breaks" },
  { key: "marathoner", emoji: "🏃", label: "Marathon Pacer", desc: "Long sessions, slow and steady" },
];

const MOTIVATIONS = [
  { key: "accountability",  emoji: "🎯", label: "Stay accountable" },
  { key: "procrastination", emoji: "⏰", label: "Beat procrastination" },
  { key: "friends",         emoji: "🤝", label: "Meet study pals" },
  { key: "progress",        emoji: "📈", label: "Track my progress" },
  { key: "vibe",            emoji: "🎧", label: "Just vibe & focus" },
];

function pipReaction(hours: number) {
  if (hours <= 2) return "😴 Take it easy!";
  if (hours <= 7) return "😊 Solid start";
  if (hours <= 15) return "🔥 Getting serious";
  if (hours <= 25) return "⚡ Beast mode";
  return "🏆 Absolute unit";
}

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1
  const [username, setUsername] = useState("");
  const [university, setUniversity] = useState("");
  // Step 2
  const [avatarSeed, setAvatarSeed] = useState(AVATAR_SEEDS[0]);
  // Step 3
  const [interests, setInterests] = useState<string[]>([]);
  // Step 4
  const [studyStyle, setStudyStyle] = useState("");
  // Step 5
  const [motivations, setMotivations] = useState<string[]>([]);
  // Step 6
  const [weeklyHours, setWeeklyHours] = useState(10);
  // Step 7
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [customFocus, setCustomFocus] = useState("");
  // Step 8
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  );

  const totalSteps = 8;

  function toggleInterest(i: string) {
    setInterests((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
    );
  }

  function toggleMotivation(m: string) {
    setMotivations((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  }

  async function handleComplete() {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/auth/login");
      return;
    }

    const finalMinutes =
      focusMinutes === -1
        ? Math.min(Math.max(parseInt(customFocus) || 25, 5), 120)
        : focusMinutes;

    // Check username uniqueness
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", username.trim())
      .neq("id", user.id)
      .single();

    if (existing) {
      setError("That username is already taken. Try something else!");
      setLoading(false);
      setStep(0);
      return;
    }

    const { error: upsertErr } = await supabase.from("profiles").upsert({
      id: user.id,
      username: username.trim(),
      avatar_url: getAvatarUrl(avatarSeed),
      study_interests: interests,
      timezone,
      default_focus_duration: finalMinutes,
      university: university.trim() || null,
      onboarding_completed: true,
    });

    if (upsertErr) {
      setError(upsertErr.message);
      setLoading(false);
      return;
    }

    router.push("/app");
    router.refresh();
  }

  const steps = [
    // ── Step 1 ──────────────────────────────────────────────────
    {
      title: "First things first — what do we call you?",
      subtitle: "Pick a username. This is what your study squad will see.",
      emoji: "👋",
      valid: username.trim().length >= 3,
      content: (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--color-text-muted)" }}
            >
              Username
            </label>
            <input
              className="input-base text-base"
              placeholder="e.g. alex_k"
              value={username}
              onChange={(e) =>
                setUsername(
                  e.target.value.replace(/[^a-z0-9_]/gi, "").toLowerCase()
                )
              }
              maxLength={20}
              autoFocus
            />
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
              Lowercase, numbers, underscores only. 3–20 chars.
            </p>
          </div>
          <div className="space-y-1.5">
            <label
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: "var(--color-text-muted)" }}
            >
              University / School{" "}
              <span style={{ fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              className="input-base"
              placeholder="e.g. MIT, Khan Academy, Self-taught"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              maxLength={80}
            />
          </div>
        </div>
      ),
    },

    // ── Step 2 ──────────────────────────────────────────────────
    {
      title: "Pick your avatar",
      subtitle: "Choose one that feels like you. You can change it later.",
      emoji: "🎨",
      valid: true,
      content: (
        <div className="grid grid-cols-6 gap-2">
          {AVATAR_SEEDS.map((seed) => (
            <motion.button
              key={seed}
              onClick={() => setAvatarSeed(seed)}
              whileTap={{ scale: 0.88 }}
              whileHover={{ scale: 1.1 }}
              className="relative rounded-full overflow-hidden transition-all"
              style={{
                outline:
                  avatarSeed === seed
                    ? "2px solid var(--color-accent)"
                    : "2px solid transparent",
                outlineOffset: "2px",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getAvatarUrl(seed)}
                alt={seed}
                className="w-12 h-12"
                style={{ backgroundColor: "var(--color-elevated)" }}
              />
              {avatarSeed === seed && (
                <div
                  className="absolute inset-0 flex items-center justify-center rounded-full"
                  style={{ backgroundColor: "rgba(13,148,136,0.3)" }}
                >
                  <Check className="w-4 h-4 text-white drop-shadow" />
                </div>
              )}
            </motion.button>
          ))}
        </div>
      ),
    },

    // ── Step 3 ──────────────────────────────────────────────────
    {
      title: "What are you studying?",
      subtitle: "Pick everything that applies — we'll find you the right rooms.",
      emoji: "📚",
      valid: interests.length > 0,
      content: (
        <div className="flex flex-wrap gap-2">
          {STUDY_INTERESTS.map((interest) => {
            const active = interests.includes(interest);
            return (
              <motion.button
                key={interest}
                onClick={() => toggleInterest(interest)}
                whileTap={{ scale: 0.95 }}
                className="px-3 py-1.5 rounded-full text-sm font-medium border transition-all"
                style={{
                  backgroundColor: active
                    ? "var(--color-accent-muted)"
                    : "var(--color-elevated)",
                  borderColor: active
                    ? "var(--color-accent)"
                    : "var(--color-border)",
                  color: active
                    ? "var(--color-accent)"
                    : "var(--color-text-secondary)",
                }}
              >
                {interest}
              </motion.button>
            );
          })}
        </div>
      ),
    },

    // ── Step 4 (NEW) ─────────────────────────────────────────────
    {
      title: "What's your study style?",
      subtitle: "Be honest — there's no wrong answer here.",
      emoji: "🧠",
      valid: studyStyle !== "",
      content: (
        <div className="grid grid-cols-2 gap-3">
          {STUDY_STYLES.map((s) => {
            const active = studyStyle === s.key;
            return (
              <motion.button
                key={s.key}
                onClick={() => setStudyStyle(s.key)}
                whileTap={{ scale: 0.97 }}
                className="flex flex-col items-start gap-1 p-4 rounded-xl border text-left transition-all"
                style={{
                  backgroundColor: active
                    ? "var(--color-accent-muted)"
                    : "var(--color-elevated)",
                  borderColor: active
                    ? "var(--color-accent)"
                    : "var(--color-border)",
                }}
              >
                <span className="text-2xl">{s.emoji}</span>
                <span
                  className="font-semibold text-sm"
                  style={{
                    color: active
                      ? "var(--color-accent)"
                      : "var(--color-text-primary)",
                  }}
                >
                  {s.label}
                </span>
                <span
                  className="text-xs"
                  style={{ color: "var(--color-text-muted)" }}
                >
                  {s.desc}
                </span>
              </motion.button>
            );
          })}
        </div>
      ),
    },

    // ── Step 5 (NEW) ─────────────────────────────────────────────
    {
      title: "Why are you here?",
      subtitle: "Pick everything that rings true. No judgment!",
      emoji: "🎯",
      valid: motivations.length > 0,
      content: (
        <div className="space-y-2">
          {MOTIVATIONS.map((m) => {
            const active = motivations.includes(m.key);
            return (
              <motion.button
                key={m.key}
                onClick={() => toggleMotivation(m.key)}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left"
                style={{
                  backgroundColor: active
                    ? "var(--color-accent-muted)"
                    : "var(--color-elevated)",
                  borderColor: active
                    ? "var(--color-accent)"
                    : "var(--color-border)",
                }}
              >
                <span className="text-xl">{m.emoji}</span>
                <span
                  className="font-medium text-sm flex-1"
                  style={{
                    color: active
                      ? "var(--color-accent)"
                      : "var(--color-text-primary)",
                  }}
                >
                  {m.label}
                </span>
                {active && (
                  <Check
                    className="w-4 h-4 flex-shrink-0"
                    style={{ color: "var(--color-accent)" }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      ),
    },

    // ── Step 6 (NEW) ─────────────────────────────────────────────
    {
      title: "How many hours a week do you want to study?",
      subtitle: "Set a goal. Even if you don't hit it — aiming helps.",
      emoji: "📅",
      valid: true,
      content: (
        <div className="space-y-5">
          <div className="text-center py-4">
            <motion.div
              key={weeklyHours}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-5xl font-bold mb-1"
              style={{ color: "var(--color-accent)" }}
            >
              {weeklyHours}h
            </motion.div>
            <div
              className="text-sm font-medium"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {pipReaction(weeklyHours)}
            </div>
          </div>
          <input
            type="range"
            min={1}
            max={40}
            step={1}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(parseInt(e.target.value))}
            className="w-full"
            style={{ accentColor: "var(--color-accent)" }}
          />
          <div
            className="flex justify-between text-xs"
            style={{ color: "var(--color-text-muted)" }}
          >
            <span>1 hr</span>
            <span>40 hrs</span>
          </div>
        </div>
      ),
    },

    // ── Step 7 ──────────────────────────────────────────────────
    {
      title: "How long do you like to lock in?",
      subtitle:
        "Your default focus session length. You can always change it per room.",
      emoji: "⏱️",
      valid:
        focusMinutes !== -1 ||
        (customFocus !== "" && parseInt(customFocus) >= 5),
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3">
            {FOCUS_OPTIONS.map((opt) => {
              const active = focusMinutes === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => setFocusMinutes(opt.value)}
                  className="p-3 rounded-xl border text-left transition-all"
                  style={{
                    backgroundColor: active
                      ? "var(--color-accent-muted)"
                      : "var(--color-elevated)",
                    borderColor: active
                      ? "var(--color-accent)"
                      : "var(--color-border)",
                  }}
                >
                  <div
                    className="font-bold text-sm"
                    style={{
                      color: active
                        ? "var(--color-accent)"
                        : "var(--color-text-primary)",
                    }}
                  >
                    {opt.label}
                  </div>
                  <div
                    className="text-xs mt-0.5"
                    style={{ color: "var(--color-text-muted)" }}
                  >
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setFocusMinutes(-1)}
            className="w-full p-3 rounded-xl border text-left transition-all"
            style={{
              backgroundColor:
                focusMinutes === -1
                  ? "var(--color-accent-muted)"
                  : "var(--color-elevated)",
              borderColor:
                focusMinutes === -1
                  ? "var(--color-accent)"
                  : "var(--color-border)",
              color:
                focusMinutes === -1
                  ? "var(--color-accent)"
                  : "var(--color-text-secondary)",
            }}
          >
            <div className="font-semibold text-sm">Custom</div>
          </button>
          {focusMinutes === -1 && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={5}
                max={120}
                placeholder="e.g. 45"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                className="input-base max-w-[120px]"
              />
              <span
                className="text-sm"
                style={{ color: "var(--color-text-muted)" }}
              >
                minutes
              </span>
            </div>
          )}
        </div>
      ),
    },

    // ── Step 8 ──────────────────────────────────────────────────
    {
      title: "One last thing — your timezone",
      subtitle: "So session times show up correctly for you.",
      emoji: "🌍",
      valid: true,
      content: (
        <div className="space-y-1.5">
          <label
            className="text-xs font-semibold uppercase tracking-wide"
            style={{ color: "var(--color-text-muted)" }}
          >
            Timezone
          </label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="input-base"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      ),
    },
  ];

  const currentStep = steps[step];

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--color-background)" }}
    >
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-6">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold text-white select-none"
              style={{ backgroundColor: "var(--color-accent)" }}
            >
              P
            </div>
            <span
              className="font-bold"
              style={{ color: "var(--color-text-primary)" }}
            >
              PrepRoom
            </span>
          </div>

          {/* Progress */}
          <div
            className="text-xs mb-2"
            style={{ color: "var(--color-text-muted)" }}
          >
            Step {step + 1} of {totalSteps}
          </div>
          <div className="flex gap-1 justify-center">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <motion.div
                key={i}
                className="h-1 rounded-full"
                animate={{
                  width: i <= step ? 24 : 16,
                  backgroundColor:
                    i <= step
                      ? "var(--color-accent)"
                      : "rgba(128,128,128,0.15)",
                }}
                transition={{ duration: 0.3 }}
              />
            ))}
          </div>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-6"
          style={{
            backgroundColor: "var(--color-card)",
            border: "1px solid var(--color-border)",
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="text-3xl mb-3">{currentStep.emoji}</div>
              <h2
                className="text-lg font-bold mb-1 leading-snug"
                style={{ color: "var(--color-text-primary)" }}
              >
                {currentStep.title}
              </h2>
              <p
                className="text-sm mb-5"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {currentStep.subtitle}
              </p>
              {currentStep.content}
            </motion.div>
          </AnimatePresence>

          {error && (
            <p
              className="text-xs rounded-lg px-3 py-2 mt-4"
              style={{
                color: "var(--color-error, #f87171)",
                backgroundColor: "rgba(248,113,113,0.1)",
                border: "1px solid rgba(248,113,113,0.2)",
              }}
            >
              {error}
            </p>
          )}

          {/* Nav buttons */}
          <div className="flex items-center justify-between mt-6">
            {step > 0 ? (
              <button
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                style={{ color: "var(--color-text-muted)" }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color = "var(--color-text-primary)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color = "var(--color-text-muted)")
                }
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Back
              </button>
            ) : (
              <div />
            )}

            {step < totalSteps - 1 ? (
              <motion.button
                onClick={() => setStep(step + 1)}
                disabled={!currentStep.valid}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: "var(--color-accent)" }}
              >
                Continue
                <ChevronRight className="w-3.5 h-3.5" />
              </motion.button>
            ) : (
              <motion.button
                onClick={handleComplete}
                disabled={!currentStep.valid || loading}
                whileTap={{ scale: 0.97 }}
                className="flex items-center gap-1.5 px-5 py-2 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: "var(--color-accent)" }}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Setting up…
                  </>
                ) : (
                  <>
                    Let&apos;s go 🚀
                    <ChevronRight className="w-3.5 h-3.5" />
                  </>
                )}
              </motion.button>
            )}
          </div>
        </div>

        {/* Footer */}
        <p
          className="text-center text-xs mt-4"
          style={{ color: "var(--color-text-muted)" }}
        >
          You can update everything in Settings later.
        </p>
      </div>
    </div>
  );
}
