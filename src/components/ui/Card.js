import { cn } from "@/lib/utils";

export default function Card({ as: Element = "article", children, className, bento = "standard", hover = true }) {
  const sizes = {
    standard: "",
    wide: "sm:col-span-2",
    tall: "sm:row-span-2",
  };
  return (
    <Element
      className={cn(
        "bg-surface border-border rounded-md border p-5",
        hover && "hover:border-accent transition-[border-color,transform] duration-200 hover:-translate-y-0.5",
        sizes[bento],
        className
      )}
    >
      {children}
    </Element>
  );
}
