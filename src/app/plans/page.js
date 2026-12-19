import { Check, Circle } from "lucide-react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import { StudyPlan } from "@/models";
import { connectDB } from "@/lib/db";
import { getActivePlanProgress, localPlanDate } from "@/server/services/user/plans";
import { STUDY_PLANS } from "@/data/study-plans";
import { GUIDE_REGISTRY } from "@/data/guide-registry";
import { startPlanAction } from "@/server/actions/plans";

export default async function PlansPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/plans");
  await connectDB();
  const progress = await getActivePlanProgress(session.user.id, localPlanDate());
  const plans = await StudyPlan.find({ user: session.user.id }).sort({ updatedAt: -1 }).lean();
  const predefined = plans.filter((plan) => plan.source === "predefined");
  const custom = plans.filter((plan) => plan.source === "custom");

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Study plans" title="Plans" description="A realistic route from now to interview ready." actions={
        <Link href="/plans/new" className="bg-accent text-accent-contrast h-11 rounded-sm px-4 py-2.5 text-sm">New custom plan</Link>
      } />
      {progress ? (
        <Card className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-muted text-xs uppercase tracking-widest">Active plan · Day {progress.currentDay}</p>
              <Link href={`/plans/${progress.id}`} className="font-heading text-text mt-2 block text-2xl font-semibold">{progress.title}</Link>
              {progress.today ? (
                <div className="mt-4 space-y-2">
                  {progress.today.items.map((item, index) => (
                    <p key={index} className="text-muted flex items-center gap-2 text-sm">
                      {item.complete ? (
                        <Check size={14} className="text-success shrink-0" aria-hidden="true" />
                      ) : (
                        <Circle size={12} className="text-warning shrink-0" aria-hidden="true" />
                      )}
                      <span>{item.type}{item.guideSlug ? ` · ${item.guideSlug}` : ""}</span>
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
            <ProgressRing value={progress.percentage} size={76} />
          </div>
          {progress.catchUp ? <p className="text-warning mt-4 text-sm">{progress.catchUp}</p> : null}
        </Card>
      ) : null}

      <section>
        <h2 className="font-heading text-text mb-4 text-2xl font-semibold">Predefined plans</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {STUDY_PLANS.map((plan) => {
            const comingSoon = [...new Set(plan.days.flatMap((day) => day.items.map((item) => item.guideSlug).filter(Boolean)))]
              .filter((slug) => !GUIDE_REGISTRY.some((guide) => guide.slug === slug));
            return (
              <Card key={plan.id}>
                <p className="text-muted text-xs">{plan.days.length} {plan.days.length === 1 ? "day" : "days"} · {plan.level}</p>
                <h3 className="font-heading text-text mt-3 text-xl font-semibold">{plan.title}</h3>
                <p className="text-muted mt-2 text-sm leading-6">{plan.description}</p>
                {comingSoon.length ? <p className="text-warning mt-3 text-xs">Includes coming-soon guides</p> : null}
                <form action={async () => {
                  "use server";
                  const result = await startPlanAction({ templateId: plan.id, startDate: localPlanDate() });
                  if (result.ok) redirect(`/plans/${result.data.id}`);
                }} className="mt-5">
                  <button type="submit" className="border-border h-11 rounded-sm border px-4 text-sm">Start plan</button>
                </form>
              </Card>
            );
          })}
        </div>
      </section>

      {custom.length ? (
        <section className="mt-8">
          <h2 className="font-heading text-text mb-4 text-2xl font-semibold">My custom plans</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {custom.map((plan) => <Link key={plan._id} href={`/plans/${plan._id}`} className="border-border bg-surface rounded-md border p-4"><p className="text-text font-semibold">{plan.title}</p><p className="text-muted mt-1 text-xs">{plan.status}</p></Link>)}
          </div>
        </section>
      ) : null}
    </PageContainer>
  );
}
