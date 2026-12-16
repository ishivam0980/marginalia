import { listGuides, getGuideBySlug } from "@/server/services/guides";
import { listCheatsheets } from "@/server/services/cheatsheets";

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const content = await listGuides();
  const guides = content.groups.flatMap((group) => group.guides);
  const entries = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/guides`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/cheatsheets`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
  ];
  for (const guide of guides) {
    entries.push({
      url: `${baseUrl}/guides/${guide.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    });
    const [detail, cheatsheets] = await Promise.all([
      getGuideBySlug(guide.slug),
      listCheatsheets(guide.slug).catch(() => []),
    ]);
    for (const section of detail.sections) {
      entries.push({
        url: `${baseUrl}/guides/${guide.slug}/${section.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const cheatsheet of cheatsheets) {
      entries.push({
        url: `${baseUrl}/guides/${guide.slug}/cheatsheets/${cheatsheet.slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }
  return entries;
}
