import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const IconButton = forwardRef(function IconButton(
  { className, label, variant = "ghost", size = "md", children, ...props },
  ref
) {
  const variants = {
    ghost: "border-transparent bg-transparent text-text hover:bg-surface-2",
    outline: "border-border bg-surface text-text hover:bg-surface-2",
  };
  const sizes = { sm: "h-9 w-9", md: "h-11 w-11", lg: "h-12 w-12" };
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});

export default IconButton;
