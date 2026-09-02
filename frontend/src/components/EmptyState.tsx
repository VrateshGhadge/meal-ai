import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
      <h3 className="font-[var(--font-display)] text-lg font-medium tracking-tight">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-[46ch] text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
