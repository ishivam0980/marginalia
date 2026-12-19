import { Star } from "lucide-react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { Story } from "@/models/Story";
import { connectDB } from "@/lib/db";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";

export default async function StoriesPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/stories");
  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q.toLowerCase() : "";
  const principle = typeof params?.principle === "string" ? params.principle : "";
  const sort = typeof params?.sort === "string" ? params.sort : "recent";
  await connectDB();
  const filter = { user: session.user.id };
  if (principle) filter.principles = principle;
  let stories = await Story.find(filter).lean();
  if (q) stories = stories.filter((story) => `${story.title} ${story.tags.join(" ")}`.toLowerCase().includes(q));
  stories.sort(sort === "strength"
    ? (a, b) => b.strength - a.strength
    : (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="STAR story bank" title="Stories" description="Prepare real, specific evidence for behavioral interviews." actions={
        <Link href="/stories/new" className="bg-accent text-accent-contrast h-11 rounded-sm px-4 py-2.5 text-sm">New story</Link>
      } />
      {stories.length ? (
        <>
          <form className="mb-5 flex flex-wrap gap-2">
            <input name="q" defaultValue={q} placeholder="Search stories" className="border-border bg-surface text-text h-11 min-w-0 flex-1 rounded-sm border px-3 text-sm sm:max-w-md" />
            <select name="principle" defaultValue={principle} className="border-border bg-surface text-text h-11 rounded-sm border px-3 text-sm">
              <option value="">All principles</option>
              {LEADERSHIP_PRINCIPLES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select name="sort" defaultValue={sort} className="border-border bg-surface text-text h-11 rounded-sm border px-3 text-sm">
              <option value="recent">Recent</option>
              <option value="strength">Strength</option>
            </select>
            <button type="submit" className="border-border h-11 rounded-sm border px-4 text-sm">Apply</button>
          </form>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stories.map((story) => {
              const words = `${story.situation} ${story.task} ${story.action} ${story.result}`.trim().split(/\s+/).filter(Boolean).length;
              const seconds = Math.max(1, Math.round((words / 130) * 60));
              const names = LEADERSHIP_PRINCIPLES.filter((item) => story.principles.includes(item.id)).map((item) => item.name);
              return (
                <Card key={story._id}>
                  <Link href={`/stories/${story._id}`} className="block">
                    <p className="text-muted text-xs">{story.context || "Project"}</p>
                    <h2 className="font-heading text-text mt-2 text-xl font-semibold">{story.title}</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {names.slice(0, 3).map((name) => <span key={name} className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs">{name}</span>)}
                    </div>
                    <div className="text-muted mt-4 flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-0.5" aria-label={`Strength ${story.strength} of 5`}>
                        {Array.from({ length: 5 }, (_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < story.strength ? "fill-accent text-accent" : "text-border"}
                            aria-hidden="true"
                          />
                        ))}
                      </span>
                      <span>· {words} words · ~{Math.ceil(seconds / 60)} min</span>
                    </div>
                  </Link>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        <Card className="text-center">
          <h2 className="font-heading text-text text-xl font-semibold">Build a STAR story bank</h2>
          <p className="text-muted mt-2 text-sm">Describe a Situation and Task, focus on what you did, and end with a measurable Result.</p>
          <Link href="/stories/new" className="bg-accent text-accent-contrast mt-5 inline-flex h-11 items-center rounded-sm px-4 text-sm">Create your first story</Link>
        </Card>
      )}
    </PageContainer>
  );
}
