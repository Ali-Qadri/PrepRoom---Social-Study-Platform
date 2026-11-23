import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  ArrowUpRight, Timer, MessageSquare, Mic, Target, History, Lock, Pause, Music,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";

const STEPS = [
  { n: "01", title: "Pick a room", body: "Join a public room for your subject, or open a private one for your group.", tile: "var(--tile-lavender)" },
  { n: "02", title: "Set a goal", body: "Write the one thing you want finished. Everyone in the room can see it.", tile: "var(--tile-butter)" },
  { n: "03", title: "Focus together", body: "The host starts the timer and the whole room works and breaks together.", tile: "var(--tile-mint)" },
];

const FEATURES = [
  { icon: Timer, title: "Shared timer", body: "25, 50 or 90 minute sessions, with breaks that start on their own." },
  { icon: MessageSquare, title: "Room chat", body: "Talk between sessions, or keep the room silent." },
  { icon: Mic, title: "Voice rooms", body: "Open a voice channel when you need to study out loud." },
  { icon: Target, title: "Goals", body: "Track what you're working on, in and out of rooms." },
  { icon: History, title: "Focus history", body: "Every finished session is logged, day by day." },
  { icon: Lock, title: "Private rooms", body: "Invite-only rooms for your class or study group." },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/app");
  }

  return (
    <div className="min-h-[100dvh]" style={{ backgroundColor: "var(--color-background)", color: "var(--color-text-primary)" }}>
      {/* Nav */}
      <header className="max-w-[1200px] mx-auto px-5 md:px-8 h-20 flex items-center justify-between gap-4">
        <Link href="/" className="rounded-md focus-ring" aria-label="PrepRoom home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2" aria-label="Account">
          <Link href="/auth/login" className="btn-ghost">Sign in</Link>
          <Link href="/auth/signup" className="btn-primary">Join free</Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="max-w-[1200px] mx-auto px-5 md:px-8 pt-6 md:pt-10 pb-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center">
          <div className="rise min-w-0">
            <h1 style={{ fontSize: "clamp(40px, 6vw, 68px)", lineHeight: 1.02, letterSpacing: "-0.04em" }} className="max-w-[12ch]">
              Study rooms that keep you on the clock
            </h1>
            <p className="mt-6 text-[18px] max-w-[40ch]" style={{ color: "var(--color-text-secondary)" }}>
              Join a room, set a goal and focus with others on one shared timer.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/auth/signup" className="btn-primary" style={{ minHeight: 48, padding: "0 24px", fontSize: 15 }}>
                Create a free account <ArrowUpRight className="w-4 h-4" />
              </Link>
              <Link href="/auth/login" className="btn-secondary" style={{ minHeight: 48, padding: "0 24px", fontSize: 15 }}>
                Sign in
              </Link>
            </div>
          </div>

          {/* Product preview: a study room, built in the app's own parts */}
          <div className="rise rise-2 min-w-0" aria-label="Preview of a study room">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
              <div className="rounded-[28px] p-6 flex flex-col min-h-[320px]" style={{ backgroundColor: "var(--tile-lavender)" }}>
                <div className="flex items-center justify-between">
                  <span className="tag" style={{ height: 30, padding: "0 12px" }}>Focusing</span>
                  <span className="text-[13px]" style={{ color: "var(--color-text-secondary)" }}>5 min break next</span>
                </div>
                <p className="num font-semibold text-center my-auto" style={{ fontSize: "clamp(64px, 9vw, 104px)", lineHeight: 1, letterSpacing: "-0.05em" }}>
                  23:41
                </p>
                <div className="h-1.5 rounded-full overflow-hidden mb-5" style={{ backgroundColor: "var(--color-hover-bg-md)" }}>
                  <div className="h-full w-[6%] rounded-full origin-left" style={{ backgroundColor: "var(--color-ink)", animation: "bar-fill 1.2s var(--ease-out) 300ms both" }} />
                </div>
                <div className="flex justify-center gap-2">
                  <span className="btn-primary pointer-events-none"><Pause className="w-4 h-4" /> Pause</span>
                  <span className="btn-secondary pointer-events-none">Take a break</span>
                </div>
              </div>
              <div className="grid gap-3 grid-cols-2 sm:grid-cols-1">
                <div className="card p-4 flex flex-col justify-between">
                  <span className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>My goal</span>
                  <span className="mt-3 text-sm font-medium leading-snug">Finish the chapter 4 problem set</span>
                </div>
                <div className="card p-4 flex flex-col justify-between">
                  <span className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>Here now</span>
                  <span className="mt-3 flex -space-x-2">
                    {["var(--tile-butter)", "var(--tile-mint)", "var(--tile-peach)", "var(--tile-sky)"].map((c, i) => (
                      <span key={i} className="w-9 h-9 rounded-full" style={{ backgroundColor: c, border: "2px solid var(--color-surface)" }} />
                    ))}
                  </span>
                </div>
                <div className="card p-4 col-span-2 sm:col-span-1 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--tile-rose)" }}>
                    <Music className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-medium">Lofi, playing for the room</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-16" aria-labelledby="how-title">
          <h2 id="how-title" style={{ fontSize: "clamp(28px, 3.4vw, 40px)", letterSpacing: "-0.03em" }}>How a session works</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="tile p-6 min-h-[240px] flex flex-col justify-between" style={{ backgroundColor: s.tile }}>
                <span className="num text-sm" style={{ color: "var(--color-text-secondary)" }}>{s.n}</span>
                <span>
                  <span className="block text-[24px] font-semibold leading-tight" style={{ letterSpacing: "-0.02em" }}>{s.title}</span>
                  <span className="block mt-2 text-[15px] max-w-[32ch]" style={{ color: "var(--color-text-secondary)" }}>{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="max-w-[1200px] mx-auto px-5 md:px-8 py-16" aria-labelledby="features-title">
          <div className="card p-6 md:p-10" style={{ borderRadius: "var(--radius-xl)" }}>
            <h2 id="features-title" style={{ fontSize: "clamp(26px, 3vw, 34px)", letterSpacing: "-0.03em" }}>In every room</h2>
            <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="flex gap-4">
                  <span className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--color-sunken)" }}>
                    <f.icon className="w-5 h-5" strokeWidth={1.75} />
                  </span>
                  <span>
                    <span className="block font-semibold">{f.title}</span>
                    <span className="block mt-1 text-sm" style={{ color: "var(--color-text-secondary)" }}>{f.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Closing action */}
        <section className="max-w-[1200px] mx-auto px-5 md:px-8 pt-4 pb-16">
          <div className="panel-inverse p-8 md:p-14 flex flex-col md:flex-row md:items-end justify-between gap-8">
            <h2 className="max-w-[16ch]" style={{ color: "var(--color-on-inverse)", fontSize: "clamp(30px, 4vw, 48px)", lineHeight: 1.05, letterSpacing: "-0.035em" }}>
              Your next session starts here
            </h2>
            <Link
              href="/auth/signup"
              className="btn-primary self-start md:self-auto"
              style={{ minHeight: 52, padding: "0 28px", fontSize: 15, backgroundColor: "var(--color-on-inverse)", borderColor: "var(--color-on-inverse)", color: "var(--color-inverse)" }}
            >
              Create a free account <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="max-w-[1200px] mx-auto px-5 md:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" style={{ borderTop: "1px solid var(--color-border)" }}>
        <Logo size={26} />
        <nav className="flex items-center gap-5 text-sm" style={{ color: "var(--color-text-secondary)" }} aria-label="Footer">
          <Link href="/auth/login" className="hover:underline underline-offset-4">Sign in</Link>
          <Link href="/auth/signup" className="hover:underline underline-offset-4">Create account</Link>
        </nav>
        <p className="text-[13px] num" style={{ color: "var(--color-text-muted)" }}>© {new Date().getFullYear()} PrepRoom</p>
      </footer>
    </div>
  );
}
