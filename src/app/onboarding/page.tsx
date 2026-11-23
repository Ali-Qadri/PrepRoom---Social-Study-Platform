"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronRight, ChevronLeft, Loader2, UserRound, Smile, BookOpen, Clock, Target,
  CalendarDays, Timer, Globe, Moon, Sunrise, Zap, Footprints, AlarmClock, Users, TrendingUp, Headphones,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { createClient } from "@/lib/supabase/client";
import { getAvatarUrl, STUDY_INTERESTS } from "@/lib/utils";

const TIMEZONES = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Europe/Moscow",
  "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata", "Asia/Bangkok", "Asia/Shanghai",
  "Asia/Tokyo", "Asia/Seoul", "Australia/Sydney", "Pacific/Auckland",
];

const FOCUS_OPTIONS = [
  { label: "25 min", value: 25, desc: "Pomodoro" },
  { label: "50 min", value: 50, desc: "Deep work" },
  { label: "90 min", value: 90, desc: "Long block" },
];

const AVATAR_SEEDS = [
  "alex", "priya", "carlos", "emily", "marcus", "sara",
  "jordan", "luna", "felix", "zara", "oliver", "maya",
];

const STUDY_STYLES = [
  { key: "night-owl",  icon: Moon,        label: "Night owl",      desc: "Best after 9pm" },
  { key: "early-bird", icon: Sunrise,     label: "Early bird",     desc: "Done before noon" },
  { key: "sprinter",   icon: Zap,         label: "Sprinter",       desc: "Short bursts, long breaks" },
  { key: "marathoner", icon: Footprints,  label: "Marathoner",     desc: "Long, steady sessions" },
];

const MOTIVATIONS = [
  { key: "accountability",  icon: Target,     label: "Stay accountable" },
  { key: "procrastination", icon: AlarmClock, label: "Stop putting things off" },
  { key: "friends",         icon: Users,      label: "Study with other people" },
  { key: "progress",        icon: TrendingUp, label: "See my progress" },
  { key: "vibe",            icon: Headphones, label: "Quiet focus with music" },
];

function paceLabel(hours: number) {
  if (hours <= 2) return "An easy start";
  if (hours <= 7) return "A steady habit";
  if (hours <= 15) return "Serious study";
  if (hours <= 25) return "Exam season";
  return "Full-time focus";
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
      setError("That username is taken. Try another one.");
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

  const choice = (active: boolean): React.CSSProperties => ({
    backgroundColor: active ? "var(--color-ink)" : "var(--color-surface)",
    borderColor: active ? "var(--color-ink)" : "var(--color-border-hover)",
    color: active ? "var(--color-on-accent)" : "var(--color-text-primary)",
    transition: "background-color var(--dur-micro), border-color var(--dur-micro), color var(--dur-micro)",
  });

  const steps = [
    {
      title: "What should we call you?",
      subtitle: "Pick a username. It's what people see in rooms.",
      icon: UserRound,
      tile: "var(--tile-lavender)",
      valid: username.trim().length >= 3,
      content: (
        <div className="space-y-5">
          <div>
            <label htmlFor="ob-username" className="label">Username</label>
            <input
              id="ob-username"
              className="input-base"
              placeholder="alex_k"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/[^a-z0-9_]/gi, "").toLowerCase())}
              maxLength={20}
              autoFocus
              aria-describedby="ob-username-hint"
            />
            <p id="ob-username-hint" className="mt-1.5 text-[13px]" style={{ color: "var(--color-text-muted)" }}>
              Lowercase letters, numbers and underscores, 3 to 20 characters.
            </p>
          </div>
          <div>
            <label htmlFor="ob-uni" className="label">School or university (optional)</label>
            <input
              id="ob-uni"
              className="input-base"
              placeholder="Where you study"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              maxLength={80}
            />
          </div>
        </div>
      ),
    },
    {
      title: "Pick an avatar",
      subtitle: "You can change it later from your profile.",
      icon: Smile,
      tile: "var(--tile-butter)",
      valid: true,
      content: (
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-3" role="radiogroup" aria-label="Avatar">
          {AVATAR_SEEDS.map((seed) => {
            const active = avatarSeed === seed;
            return (
              <motion.button
                key={seed}
                role="radio"
                aria-checked={active}
                aria-label={seed}
                onClick={() => setAvatarSeed(seed)}
                whileTap={{ scale: 0.92 }}
                className="relative rounded-2xl overflow-hidden aspect-square"
                style={{
                  backgroundColor: "var(--color-sunken)",
                  boxShadow: active ? "0 0 0 2px var(--color-ink)" : "none",
                  transition: "box-shadow var(--dur-micro)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={getAvatarUrl(seed)} alt="" className="w-full h-full" />
                {active && (
                  <span className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--color-ink)", color: "var(--color-on-accent)" }}>
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      ),
    },
    {
      title: "What are you studying?",
      subtitle: "Pick everything that fits. It helps us suggest rooms.",
      icon: BookOpen,
      tile: "var(--tile-mint)",
      valid: interests.length > 0,
      content: (
        <div className="flex flex-wrap gap-2">
          {STUDY_INTERESTS.map((interest) => (
            <button
              key={interest}
              onClick={() => toggleInterest(interest)}
              aria-pressed={interests.includes(interest)}
              className="chip"
              style={{ height: 40, fontSize: 14 }}
            >
              {interests.includes(interest) && <Check className="w-3.5 h-3.5" />}
              {interest}
            </button>
          ))}
        </div>
      ),
    },
    {
      title: "When do you study best?",
      subtitle: "There's no wrong answer.",
      icon: Clock,
      tile: "var(--tile-peach)",
      valid: studyStyle !== "",
      content: (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Study style">
          {STUDY_STYLES.map((s) => {
            const active = studyStyle === s.key;
            return (
              <button
                key={s.key}
                role="radio"
                aria-checked={active}
                onClick={() => setStudyStyle(s.key)}
                className="flex flex-col items-start gap-3 p-4 rounded-[18px] border text-left"
                style={choice(active)}
              >
                <s.icon className="w-5 h-5" />
                <span>
                  <span className="block font-semibold text-sm">{s.label}</span>
                  <span className="block text-[13px] mt-0.5 opacity-70">{s.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      ),
    },
    {
      title: "What brings you here?",
      subtitle: "Pick as many as you like.",
      icon: Target,
      tile: "var(--tile-sky)",
      valid: motivations.length > 0,
      content: (
        <div className="space-y-2">
          {MOTIVATIONS.map((m) => {
            const active = motivations.includes(m.key);
            return (
              <button
                key={m.key}
                onClick={() => toggleMotivation(m.key)}
                aria-pressed={active}
                className="w-full flex items-center gap-3 px-4 h-14 rounded-[16px] border text-left"
                style={choice(active)}
              >
                <m.icon className="w-[18px] h-[18px]" />
                <span className="font-medium text-sm flex-1">{m.label}</span>
                {active && <Check className="w-4 h-4" />}
              </button>
            );
          })}
        </div>
      ),
    },
    {
      title: "How many hours a week?",
      subtitle: "A weekly target to aim for. You can change it any time.",
      icon: CalendarDays,
      tile: "var(--tile-rose)",
      valid: true,
      content: (
        <div className="space-y-5">
          <div className="text-center py-4">
            <motion.p
              key={weeklyHours}
              initial={{ y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className="num font-semibold"
              style={{ fontSize: 64, lineHeight: 1, letterSpacing: "-0.04em" }}
            >
              {weeklyHours}h
            </motion.p>
            <p className="mt-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>{paceLabel(weeklyHours)}</p>
          </div>
          <label htmlFor="ob-hours" className="sr-only">Hours per week</label>
          <input
            id="ob-hours"
            type="range"
            min={1}
            max={40}
            step={1}
            value={weeklyHours}
            onChange={(e) => setWeeklyHours(parseInt(e.target.value))}
            className="w-full"
            style={{ accentColor: "var(--color-ink)" }}
          />
          <div className="flex justify-between text-[13px] num" style={{ color: "var(--color-text-muted)" }}>
            <span>1 hour</span>
            <span>40 hours</span>
          </div>
        </div>
      ),
    },
    {
      title: "How long is one session?",
      subtitle: "Your default focus length. Each room can change it.",
      icon: Timer,
      tile: "var(--tile-lavender)",
      valid: focusMinutes !== -1 || (customFocus !== "" && parseInt(customFocus) >= 5),
      content: (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Focus length">
            {FOCUS_OPTIONS.map((opt) => {
              const active = focusMinutes === opt.value;
              return (
                <button
                  key={opt.value}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setFocusMinutes(opt.value)}
                  className="p-4 rounded-[18px] border text-left"
                  style={choice(active)}
                >
                  <span className="num block font-semibold text-[22px] leading-none">{opt.value}</span>
                  <span className="block text-[13px] mt-1.5 opacity-70">{opt.desc}</span>
                </button>
              );
            })}
          </div>
          <button
            onClick={() => setFocusMinutes(-1)}
            aria-pressed={focusMinutes === -1}
            className="w-full h-12 px-4 rounded-[16px] border text-left text-sm font-medium"
            style={choice(focusMinutes === -1)}
          >
            Custom length
          </button>
          {focusMinutes === -1 && (
            <div className="flex items-center gap-3">
              <label htmlFor="ob-custom" className="sr-only">Custom minutes</label>
              <input
                id="ob-custom"
                type="number"
                min={5}
                max={120}
                placeholder="45"
                value={customFocus}
                onChange={(e) => setCustomFocus(e.target.value)}
                className="input-base max-w-[120px]"
              />
              <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>minutes, 5 to 120</span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Last thing: your time zone",
      subtitle: "So session times show correctly for you.",
      icon: Globe,
      tile: "var(--tile-mint)",
      valid: true,
      content: (
        <div>
          <label htmlFor="ob-tz" className="label">Time zone</label>
          <select id="ob-tz" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="input-base">
            {!TIMEZONES.includes(timezone) && <option value={timezone}>{timezone}</option>}
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>
      ),
    },
  ];

  const currentStep = steps[step];
  const StepIcon = currentStep.icon;

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ backgroundColor: "var(--color-background)" }}>
      <header className="flex items-center justify-between gap-4 px-6 sm:px-10 py-6">
        <Logo />
        <span className="text-sm num" style={{ color: "var(--color-text-muted)" }}>
          Step {step + 1} of {totalSteps}
        </span>
      </header>

      <div className="px-6 sm:px-10">
        <div className="max-w-[560px] mx-auto h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--color-hover-bg-md)" }} role="progressbar" aria-valuemin={1} aria-valuemax={totalSteps} aria-valuenow={step + 1} aria-label="Setup progress">
          <motion.div
            className="h-full rounded-full origin-left"
            style={{ backgroundColor: "var(--color-ink)" }}
            animate={{ scaleX: (step + 1) / totalSteps }}
            initial={false}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-[560px]">
          <div className="card p-6 sm:p-8" style={{ borderRadius: "var(--radius-xl)" }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.2 }}
              >
                <span className="w-12 h-12 rounded-[16px] flex items-center justify-center mb-5" style={{ backgroundColor: currentStep.tile }} aria-hidden="true">
                  <StepIcon className="w-5 h-5" />
                </span>
                <h1 className="leading-snug" style={{ fontSize: 26 }}>{currentStep.title}</h1>
                <p className="mt-1.5 mb-6" style={{ color: "var(--color-text-secondary)" }}>{currentStep.subtitle}</p>
                {currentStep.content}
              </motion.div>
            </AnimatePresence>

            {error && (
              <p role="alert" className="text-[13px] rounded-xl px-4 py-3 mt-5" style={{ color: "var(--color-error)", backgroundColor: "var(--color-destructive-muted)" }}>
                {error}
              </p>
            )}

            <div className="flex items-center justify-between mt-8">
              {step > 0 ? (
                <button onClick={() => setStep(step - 1)} className="btn-ghost -ml-3">
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
              ) : (
                <span />
              )}
              {step < totalSteps - 1 ? (
                <button onClick={() => setStep(step + 1)} disabled={!currentStep.valid} className="btn-primary" style={{ minWidth: 132 }}>
                  Continue <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleComplete} disabled={!currentStep.valid || loading} className="btn-primary" style={{ minWidth: 150 }}>
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Setting up
                    </>
                  ) : (
                    <>
                      Finish setup <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
          <p className="text-center text-[13px] mt-5" style={{ color: "var(--color-text-muted)" }}>
            You can change all of this later in Settings.
          </p>
        </div>
      </main>
    </div>
  );
}
