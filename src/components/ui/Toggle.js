import { forwardRef } from "react";
import { cn } from "@/lib/utils";

export const Checkbox = forwardRef(function Checkbox({ className, label, ...props }, ref) {
  return (
    <label className="text-text flex min-h-11 items-center gap-3 text-sm">
      <input
        ref={ref}
        type="checkbox"
        className={cn("accent-accent h-4 w-4", className)}
        {...props}
      />
      {label ? <span>{label}</span> : null}
    </label>
  );
});

export const Switch = forwardRef(function Switch({ className, label, checked, ...props }, ref) {
  return (
    <label className="text-text flex min-h-11 cursor-pointer items-center gap-3 text-sm">
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        className={cn(
          "border-border relative h-6 w-11 rounded-full border transition-colors",
          checked ? "bg-accent border-accent" : "bg-surface-2",
          className
        )}
        {...props}
      >
        <span
          className={cn(
            "bg-accent-contrast absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full shadow-sm transition-transform",
            checked ? "left-6" : "left-1"
          )}
        />
      </button>
      {label ? <span>{label}</span> : null}
    </label>
  );
});
