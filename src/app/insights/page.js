import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function InsightsPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/dashboard?view=insights");
  const params = await searchParams;
  const tab = typeof params?.tab === "string" ? `&tab=${encodeURIComponent(params.tab)}` : "";
  redirect(`/dashboard?view=insights${tab}`);
}
