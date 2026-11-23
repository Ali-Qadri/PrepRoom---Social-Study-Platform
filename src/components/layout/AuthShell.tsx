import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

const STEPS = [
  { n: "01", title: "Pick a room", body: "Public rooms by subject, or a private one for your group.", tile: "var(--tile-lavender)" },
  { n: "02", title: "Set a goal", body: "One thing you want finished by the end of the session.", tile: "var(--tile-butter)" },
  { n: "03", title: "Focus together", body: "A shared timer keeps everyone on the same clock.", tile: "var(--tile-mint)" },
];

/** Split layout for sign-in screens: the form on the left, what PrepRoom does on the right. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="min-h-[100dvh] grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]" style={{ backgroundColor: "var(--color-background)" }}>
      <div className="flex flex-col px-6 sm:px-10 py-8">
        <Link href="/" className="self-start rounded-md focus-ring" aria-label="PrepRoom home">
          <Logo />
        </Link>
        <main className="flex-1 flex items-center justify-center py-10">
          <div className="w-full max-w-[400px] rise">
            <h1 style={{ fontSize: 32 }}>{title}</h1>
            {subtitle && <p className="mt-2" style={{ color: "var(--color-text-secondary)" }}>{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-sm" style={{ color: "var(--color-text-secondary)" }}>{footer}</div>}
          </div>
        </main>
      </div>

      <aside className="hidden lg:flex p-4" aria-hidden="true">
        <div className="panel-inverse flex-1 flex flex-col justify-between p-10 xl:p-12 overflow-hidden">
          <p className="max-w-[18ch] font-semibold" style={{ fontSize: 40, lineHeight: 1.1, letterSpacing: "-0.03em", color: "var(--color-on-inverse)" }}>
            Study alongside people who are studying too.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                className={`rise rise-${i + 2} tile p-5 min-h-[220px] flex flex-col justify-between`}
                style={{ backgroundColor: s.tile, color: "var(--color-text-primary)" }}
              >
                <span className="num text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{s.n}</span>
                <span>
                  <span className="block text-[18px] font-semibold leading-tight">{s.title}</span>
                  <span className="block mt-2 text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{s.body}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
