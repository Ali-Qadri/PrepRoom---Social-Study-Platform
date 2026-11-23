import { cn } from "@/lib/utils";

/** The one container recipe every app screen shares. */
export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("w-full max-w-[1240px] mx-auto px-5 md:px-8 lg:px-10 pt-2 pb-16", className)}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="rise flex flex-wrap items-end justify-between gap-4 mb-8">
      <div className="min-w-0">
        <h1>{title}</h1>
        {description && (
          <p className="mt-1.5 text-[15px]" style={{ color: "var(--color-text-secondary)" }}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  action,
}: {
  title: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2>{title}</h2>
      {action}
    </div>
  );
}

/** Empty state: what belongs here, and the one action that fills it. */
export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center text-center px-6 py-12 rounded-[20px]", className)}
      style={{ border: "1px dashed var(--color-border-hover)" }}
    >
      {icon && (
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
          style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text-secondary)", border: "1px solid var(--color-border)" }}
        >
          {icon}
        </div>
      )}
      <p className="font-medium">{title}</p>
      {body && <p className="mt-1 text-sm max-w-[34ch]" style={{ color: "var(--color-text-secondary)" }}>{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
