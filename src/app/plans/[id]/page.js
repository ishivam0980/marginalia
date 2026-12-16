import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import { StudyPlan } from "@/models";
import { connectDB } from "@/lib/db";
import { getActivePlanProgress, localPlanDate } from "@/server/services/user/plans";

export default async function PlanDetailPage({ params }) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const { id } = await params;
  await connectDB();
  const plan = await StudyPlan.findOne({ _id: id, user: session.user.id }).lean();
  if (!plan) notFound();
  const progress = await getActivePlanProgress(session.user.id, localPlanDate());
  const detailed = progress?.id === id ? progress : { days: plan.days.map((day, index) => ({ ...day, date: plan.startDate, complete: false, overdue: false, items: day.items.map((item) => ({ ...item, complete: false })) })) };
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Study plan" title={plan.title} description={`${plan.days.length} days · ${plan.status}`} actions={
        <div className="flex gap-2">
          <form action={`/plans/new?copy=${plan._id}`}><Link href={`/plans/new?copy=${plan._id}`} className="border-border h-11 rounded-sm border px-4 py-2.5 text-sm">Duplicate</Link></form>
        </div>
      } />
      <div className="mb-7 flex justify-end"><ProgressRing value={progress?.percentage || 0} size={76} /></div>
      <div className="space-y-4">
        {detailed.days.map((day, index) => (
          <Card key={`${day.title}-${index}`} hover={false} className={day.overdue ? "border-danger" : ""}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-muted text-xs">Day {index + 1} · {day.date}</p>
                <h2 className="font-heading text-text mt-2 text-xl font-semibold">{day.title}</h2>
              </div>
              {day.complete ? <span className="text-success text-xs">Complete</span> : day.overdue ? <span className="text-danger text-xs">Overdue</span> : null}
            </div>
            <div className="mt-4 space-y-2">
              {day.items.map((item, itemIndex) => {
                let href = item.guideSlug ? `/guides/${item.guideSlug}` : "/plans";
                if (item.type === "review") href = "/review";
                if (item.type === "practice") href = `/practice/${item.mode || "quiz"}?start=1&count=${item.count || 10}${item.guideSlug ? `&guide=${item.guideSlug}` : ""}`;
                if (item.type === "cheatsheet") href = `/guides/${item.guideSlug}/cheatsheets`;
                return (
                  <Link key={itemIndex} href={href} className="border-border flex min-h-12 items-center justify-between rounded-sm border px-3 text-sm">
                    <span className="text-text capitalize">{item.type}{item.guideSlug ? ` · ${item.guideSlug}` : ""}</span>
                    <span className={item.complete ? "text-success" : "text-muted"}>{item.complete ? "Complete" : item.touched != null ? `${item.touched}/${item.total}` : "Open"}</span>
                  </Link>
                );
              })}
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  );
}
