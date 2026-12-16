import { cn } from "@/lib/utils";

export function Skeleton({ className }) {
  return <div className={cn("bg-surface-2 animate-pulse rounded-sm", className)} />;
}

export function Spinner({ className, label = "Loading" }) {
  return (
    <span role="status" aria-label={label} className={cn("border-border border-t-accent inline-block h-5 w-5 animate-spin rounded-full border-2", className)} />
  );
}

export function ProgressRing({ value = 0, size = 56, stroke = 5, label }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, value)) / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} aria-label={label || `${value}% progress`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-[stroke-dashoffset] duration-300" />
      </svg>
      <span className="text-text absolute text-xs font-semibold">{Math.round(value)}%</span>
    </div>
  );
}

export function ProgressBar({ value = 0, label }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(value)} className="bg-surface-2 h-2 overflow-hidden rounded-full">
      <div className="bg-accent h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}
