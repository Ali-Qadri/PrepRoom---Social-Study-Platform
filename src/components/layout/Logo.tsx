export function Logo({ size = 32, showWord = true }: { size?: number; showWord?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className="inline-flex items-center justify-center flex-shrink-0"
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.32,
          backgroundColor: "var(--color-ink)",
          color: "var(--color-on-accent)",
        }}
        aria-hidden="true"
      >
        {/* a door ajar: the room mark */}
        <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 16 16" fill="none">
          <path d="M3 14V2.5h7.5V14" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6.5 3.6 12.8 2v12l-6.3-1.6z" fill="currentColor" />
        </svg>
      </span>
      {showWord && (
        <span className="text-[17px] font-semibold" style={{ letterSpacing: "-0.03em", color: "var(--color-text-primary)" }}>
          PrepRoom
        </span>
      )}
    </span>
  );
}
