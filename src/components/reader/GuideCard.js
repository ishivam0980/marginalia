import Link from "next/link";
import Card from "@/components/ui/Card";

export default function GuideCard({ guide, compact = false }) {
  const content = (
    <>
      <div className="text-muted font-mono text-xs">Guide {String(guide.number).padStart(2, "0")}</div>
      <h3 className="font-heading text-text mt-3 text-xl leading-tight font-semibold sm:text-2xl">
        {guide.title}
      </h3>
      <div className="text-muted mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        <span>{guide.questionCount || 0} questions</span>
        <span>{guide.sectionCount || 0} sections</span>
      </div>
    </>
  );

  if (guide.status === "draft") {
    return (
      <Card hover={false} className="min-w-0 opacity-55">
        {content}
        <span className="text-muted mt-4 inline-block text-xs font-medium uppercase tracking-widest">Coming soon</span>
      </Card>
    );
  }

  return (
    <Card className={compact ? "min-w-0 p-4" : "min-w-0"}>
      <Link href={`/guides/${guide.slug}`} className="block h-full min-w-0">
        {content}
      </Link>
    </Card>
  );
}
