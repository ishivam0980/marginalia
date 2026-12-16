import Link from "next/link";
import { auth } from "@/auth";
import { Brain, CircleHelp, Mic } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { getPracticeStats } from "@/server/services/user/practice";

export const metadata = { title: "Practice", description: "Practice interview questions in three modes." };

export default async function PracticeHub() {
  const session = await auth();
  const stats = session?.user?.id ? await getPracticeStats(session.user.id) : null;
  const modes = [
    { href: "/practice/flashcards", title: "Flashcards", description: "Flip, recall and mark what needs another pass.", icon: Brain },
    { href: "/practice/quiz", title: "Quiz", description: "Reveal answers and predict output under time pressure.", icon: CircleHelp },
    { href: "/practice/mock", title: "Mock Interview", description: "Answer aloud or by typing in an interview-style session.", icon: Mic },
  ];
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Practice modes" title="Practice" description="Use focused recall to turn reading into memory." />
      {!session?.user ? (
        <p className="border-border mb-6 rounded-sm border px-4 py-3 text-sm">
          <span className="text-muted">Practice works without an account. </span>
          <Link href="/signin" className="text-accent font-semibold">Sign in to save results.</Link>
        </p>
      ) : null}
      <section className="grid gap-4 lg:grid-cols-3">
        {modes.map((mode) => (
          <Card key={mode.title}>
            <Link href={`${mode.href}?start=0`} className="block">
              <mode.icon size={22} className="text-accent" />
              <h2 className="font-heading text-text mt-5 text-2xl font-semibold">{mode.title}</h2>
              <p className="text-muted mt-2 text-sm leading-6">{mode.description}</p>
              <span className="text-accent mt-5 inline-block text-sm font-semibold">Set up session</span>
            </Link>
          </Card>
        ))}
      </section>
      {session?.user ? (
        <>
          <section className="mt-8">
            <h2 className="font-heading text-text mb-4 text-xl font-semibold">Quick start</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ["Revisit", "revisit"],
                ["Due for review", "due-for-review"],
                ["Not seen", "not-seen"],
              ].map(([label, source]) => (
                <Link key={source} href={`/practice/quiz?start=1&count=10&source=${source}`} className="border-border bg-surface hover:border-accent rounded-md border p-4">
                  <p className="text-text font-semibold">10 {label}</p>
                </Link>
              ))}
            </div>
          </section>
          <section className="mt-8 grid gap-4 sm:grid-cols-3">
            {["flashcards", "quiz", "mock"].map((mode) => (
              <Card key={mode}>
                <p className="text-muted text-xs uppercase tracking-widest">{mode}</p>
                <p className="font-heading text-text mt-3 text-3xl font-semibold">{stats.byMode[mode].sessions}</p>
                <p className="text-muted mt-1 text-xs">{stats.byMode[mode].averageScore}% average</p>
              </Card>
            ))}
          </section>
          {stats.recent.length ? (
            <section className="mt-8">
              <h2 className="font-heading text-text mb-3 text-xl font-semibold">Recent sessions</h2>
              <div className="divide-border border-border divide-y rounded-md border">
                {stats.recent.map((item) => (
                  <div key={item.id} className="flex items-center justify-between px-4 py-3">
                    <span className="text-text text-sm capitalize">{item.mode}</span>
                    <span className="text-muted text-xs">{item.score}% · {item.durationSec}s</span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </>
      ) : null}
    </PageContainer>
  );
}
