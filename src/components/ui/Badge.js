import { cn } from "@/lib/utils";

export function Badge({ children, tone = "neutral", className }) {
  const tones = {
    neutral: "border-border bg-surface-2 text-text",
    accent: "border-accent bg-accent text-accent-contrast",
    success: "border-success bg-success text-accent-contrast",
    warning: "border-warning bg-warning text-accent-contrast",
    danger: "border-danger bg-danger text-accent-contrast",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-1 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Tag({ children, className, onRemove }) {
  return (
    <span className={cn("border-border bg-surface text-muted inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs", className)}>
      {children}
      {onRemove ? (
        <button type="button" onClick={onRemove} className="hover:text-text ml-1" aria-label={`Remove ${children}`}>
          ×
        </button>
      ) : null}
    </span>
  );
}
