import { redirect } from "next/navigation";
import { getGuideBySlug } from "@/server/services/guides";
import { cached, CACHE_TAGS } from "@/server/lib/cache";

const getGuide = (slug) =>
  cached(
    async () => getGuideBySlug(slug),
    ["reader-guide", slug],
    [CACHE_TAGS.guide(slug)],
    3600
  )();

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  return {
    title: `${guide.title} | Interview Guides`,
    description: guide.description || `Study ${guide.title} interview questions and answers.`,
  };
}

export default async function GuidePage({ params }) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  if (!guide.sections.length) {
    redirect("/guides");
  }
  redirect(`/guides/${slug}/${guide.sections[0].slug}`);
}
