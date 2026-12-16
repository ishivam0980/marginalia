import { forwardRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const fieldClass =
  "border-border bg-surface text-text placeholder:text-muted focus:border-accent focus:ring-focus-ring h-11 w-full rounded-sm border px-3 text-sm outline-none transition-colors focus:ring-2";

export const Input = forwardRef(function Input({ className, ...props }, ref) {
  return <input ref={ref} className={cn(fieldClass, className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(fieldClass, "h-auto min-h-28 resize-y py-3", className)}
      {...props}
    />
  );
});

export const Select = forwardRef(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(fieldClass, "appearance-none pr-10", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="text-muted pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
});
