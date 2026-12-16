import { forwardRef } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const variants = {
  solid: "bg-accent text-accent-contrast hover:brightness-95 border-accent",
  outline: "border-border bg-surface text-text hover:bg-surface-2",
  ghost: "border-transparent bg-transparent text-text hover:bg-surface-2",
  danger: "border-danger bg-danger text-accent-contrast hover:brightness-95",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

const Button = forwardRef(function Button(
  { className, variant = "solid", size = "md", loading = false, disabled, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-sm border font-medium transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});

export default Button;
