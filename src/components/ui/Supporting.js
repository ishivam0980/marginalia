import Image from "next/image";
import { cn } from "@/lib/utils";

export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div className={cn("border-border bg-surface mx-auto flex max-w-lg flex-col items-center rounded-md border px-6 py-12 text-center", className)}>
      {icon ? <div className="bg-surface-2 text-accent mb-4 flex h-12 w-12 items-center justify-center rounded-full">{icon}</div> : null}
      <h2 className="font-heading text-text text-xl font-semibold">{title}</h2>
      {description ? <p className="text-muted mt-2 max-w-md text-sm leading-6">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Kbd({ children, className }) {
  return <kbd className={cn("border-border bg-surface-2 text-muted rounded-sm border px-1.5 py-0.5 font-mono text-xs", className)}>{children}</kbd>;
}

export function Avatar({ src, name = "", size = "md", className }) {
  const sizes = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-12 w-12 text-base" };
  const initials = name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return src ? (
    <Image
      src={src}
      alt={name}
      width={size === "lg" ? 48 : size === "sm" ? 32 : 40}
      height={size === "lg" ? 48 : size === "sm" ? 32 : 40}
      unoptimized
      className={cn("border-border rounded-full border object-cover", sizes[size], className)}
    />
  ) : (
    <span className={cn("bg-accent text-accent-contrast inline-flex items-center justify-center rounded-full font-semibold", sizes[size], className)}>{initials || "?"}</span>
  );
}

export function Divider({ className, orientation = "horizontal" }) {
  return <div role="separator" aria-orientation={orientation} className={cn("bg-border", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className)} />;
}
