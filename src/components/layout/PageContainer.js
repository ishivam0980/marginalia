import { cn } from "@/lib/utils";

export default function PageContainer({ children, className, as: Element = "div" }) {
  return (
    <Element
      className={cn(
        "mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8",
        className
      )}
    >
      {children}
    </Element>
  );
}
