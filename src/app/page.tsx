import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  BookOpen, Users, Timer, MessageSquare, Mic, Target, BarChart2,
  ArrowRight, ChevronRight, Zap, Shield, Globe
} from "lucide-react";

export default async function LandingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    redirect("/app");
  }

  return (
    <div className="min-h-screen bg-background text-text-primary">
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06] bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight">PrepRoom</span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm text-text-secondary">
            <a href="#features" className="hover:text-text-primary transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-text-primary transition-colors">How it works</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="text-sm text-text-secondary hover:text-text-primary transition-colors hidden sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/auth/signup"
              className="bg-accent hover:bg-accent-hover text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
            >
              Join free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent/20 rounded-full px-3 py-1 mb-6">
            <Zap className="w-3 h-3 text-accent" />
            <span className="text-xs text-accent-light font-medium">Free for students · no credit card needed</span>
          </div>

          <h1 className="text-4xl md:text-6xl font-bold mb-5 leading-[1.1] tracking-tight">
            Where cramming becomes{" "}
            <span className="text-gradient">a team sport.</span>
          </h1>

          <p className="text-lg text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            Virtual study rooms for students who actually want to get stuff done.
            Goals, timers, voice chat, and a squad to keep you honest — all in one tab.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/auth/signup"
              className="bg-accent hover:bg-accent-hover text-white font-medium px-6 py-2.5 rounded-md transition-colors inline-flex items-center justify-center gap-2"
            >
              Start studying free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/auth/login"
              className="bg-elevated hover:bg-white/10 border border-white/10 text-text-primary font-medium px-6 py-2.5 rounded-md transition-colors inline-flex items-center justify-center gap-2"
            >
              Browse rooms
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Product Preview */}
        <div className="max-w-5xl mx-auto mt-16">
          <div className="relative bg-card border border-white/[0.07] rounded-2xl overflow-hidden shadow-elevated">
            {/* Mock browser bar */}
            <div className="bg-elevated/50 border-b border-white/[0.07] px-5 py-3.5 flex items-center gap-3">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-error/60" />
                <div className="w-3 h-3 rounded-full bg-warning/60" />
                <div className="w-3 h-3 rounded-full bg-success/60" />
              </div>
              <div className="flex-1 bg-background/60 rounded-md h-5 max-w-xs mx-auto flex items-center justify-center">
                <span className="text-[10px] text-text-muted">preproom.app/room/cs-study-hall</span>
              </div>
            </div>

            <div className="p-6 grid grid-cols-3 gap-4 min-h-[280px]">
              {/* Left: timer area */}
              <div className="col-span-2 space-y-4">
                <div>
                  <div className="text-xs text-text-muted mb-1">CS Study Hall · Computer Science</div>
                  <div className="text-base font-semibold">Focus session in progress 🔥</div>
                </div>

                <div className="bg-background border border-white/[0.07] rounded-xl p-6 text-center">
                  <div className="text-xs text-accent mb-2 font-medium uppercase tracking-widest">Focus</div>
                  <div className="text-6xl font-bold tabular-nums tracking-tight text-text-primary mb-4">
                    23:41
                  </div>
                  <div className="flex justify-center gap-2">
                    <div className="bg-elevated px-3 py-1.5 rounded-md text-xs text-text-secondary">Pause</div>
                    <div className="bg-elevated px-3 py-1.5 rounded-md text-xs text-text-secondary">End</div>
                  </div>
                </div>

                <div className="bg-background border border-white/[0.07] rounded-lg p-3">
                  <div className="text-xs text-text-muted mb-1.5">My goal</div>
                  <div className="text-sm text-text-primary">Complete 3 binary tree exercises</div>
                  <div className="mt-2 h-1.5 bg-white/5 rounded-full">
                    <div className="h-full w-2/3 bg-accent rounded-full" />
                  </div>
                </div>
              </div>

              {/* Right: members */}
              <div className="space-y-3">
                <div className="text-xs font-medium text-text-muted uppercase tracking-widest">
                  Online · 4
                </div>
                {[
                  { name: "alex_k",   status: "studying", color: "bg-success/80" },
                  { name: "priya_m",  status: "studying", color: "bg-success/80" },
                  { name: "carlos_r", status: "on break", color: "bg-warning/80" },
                  { name: "you",      status: "studying", color: "bg-success/80" },
                ].map((m) => (
                  <div key={m.name} className="flex items-center gap-2.5 py-1">
                    <div className="w-7 h-7 rounded-full bg-elevated flex items-center justify-center text-[10px] font-medium text-text-secondary relative">
                      {m.name.charAt(0).toUpperCase()}
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full ${m.color} border border-background`} />
                    </div>
                    <div>
                      <div className="text-xs text-text-primary leading-none mb-0.5">{m.name}</div>
                      <div className="text-[10px] text-text-muted capitalize">{m.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold mb-3">Up and running in 60 seconds</h2>
            <p className="text-text-secondary">No tutorials. No overwhelm. Just open and study.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                icon: Globe,
                title: "Pick a room",
                desc: "Browse open study rooms by subject. Filter by quiet mode or voice. No invite needed for public rooms — just jump in.",
              },
              {
                step: "02",
                icon: Target,
                title: "Set your goal",
                desc: "What do you want to finish this session? Write it down. Tell the room. Now you can't back out. 😤",
              },
              {
                step: "03",
                icon: Timer,
                title: "Study (for real)",
                desc: "Lock in with a shared Pomodoro timer. Everyone's on the clock together. Break when the room breaks.",
              },
            ].map((item) => (
              <div key={item.step} className="relative">
                <div className="bg-card border border-white/[0.07] rounded-xl p-5">
                  <div className="text-xs font-bold text-accent/60 mb-3">{item.step}</div>
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center mb-3">
                    <item.icon className="w-4 h-4 text-accent" />
                  </div>
                  <h3 className="font-semibold mb-2">{item.title}</h3>
                  <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-2xl font-bold mb-3">Built for students who actually study</h2>
            <p className="text-text-secondary">Not another productivity app. This one actually works with how you study.</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: Users,
                title: "Study rooms",
                desc: "Public or private. Quiet solo vibes or chaotic group energy. You pick.",
              },
              {
                icon: Timer,
                title: "Shared Pomodoro",
                desc: "One timer for everyone. No more \"just 5 more minutes\" lying to yourself.",
              },
              {
                icon: MessageSquare,
                title: "Room chat",
                desc: "Real-time messages with typing indicators. Ask questions without killing the vibe.",
              },
              {
                icon: Mic,
                title: "Voice rooms",
                desc: "Optional live audio via LiveKit. Mute when you're zoning out. No judgment.",
              },
              {
                icon: Target,
                title: "Session goals",
                desc: "Set it, share it, crush it. Public goals hit 3× more often. Science, probably.",
              },
              {
                icon: BarChart2,
                title: "Focus history",
                desc: "Track your hours, streaks, and completed goals. Proof that you actually tried.",
              },
              {
                icon: Shield,
                title: "Private rooms",
                desc: "Invite-only with secure links. Build your own squad, no randos allowed.",
              },
              {
                icon: Zap,
                title: "Live presence",
                desc: "See who's studying, who's on break, who lied about starting. Real-time status.",
              },
              {
                icon: BookOpen,
                title: "Any subject",
                desc: "CS, math, med, law, languages. If you study it, there's probably a room for it.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="bg-card border border-white/[0.07] rounded-xl p-4 hover:border-white/[0.12] transition-colors"
              >
                <div className="w-7 h-7 rounded-md bg-accent/10 flex items-center justify-center mb-3">
                  <feature.icon className="w-3.5 h-3.5 text-accent" />
                </div>
                <h3 className="font-semibold text-sm mb-1">{feature.title}</h3>
                <p className="text-xs text-text-secondary leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 border-t border-white/[0.06]">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-4xl mb-5 select-none">🦉</div>
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Your study era starts now.
          </h2>
          <p className="text-text-secondary mb-8">
            Create your free account. Find a room. Set a goal. Actually do the thing.
          </p>
          <Link
            href="/auth/signup"
            className="bg-accent hover:bg-accent-hover text-white font-medium px-8 py-3 rounded-md transition-colors inline-flex items-center gap-2"
          >
            Let&apos;s go
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center">
              <BookOpen className="w-3 h-3 text-white" />
            </div>
            <span className="font-bold text-sm">PrepRoom</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-text-muted">
            <Link href="/about" className="hover:text-text-secondary transition-colors">About</Link>
            <Link href="/contact" className="hover:text-text-secondary transition-colors">Contact</Link>
            <Link href="/privacy" className="hover:text-text-secondary transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-text-secondary transition-colors">Terms</Link>
          </div>

          <p className="text-xs text-text-muted">
            © {new Date().getFullYear()} PrepRoom · made for students 📚
          </p>
        </div>
      </footer>
    </div>
  );
}
