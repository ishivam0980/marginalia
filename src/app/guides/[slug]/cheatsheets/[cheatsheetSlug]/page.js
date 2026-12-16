import { notFound } from "next/navigation";
import { getCheatsheet, listCheatsheets } from "@/server/services/cheatsheets";
import { getGuideBySlug } from "@/server/services/guides";
import { cached, CACHE_TAGS } from "@/server/lib/cache";
import CheatsheetReader from "@/components/cheatsheets/CheatsheetReader";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { CheatsheetView } from "@/models/CheatsheetView";
import { Cheatsheet } from "@/models/Cheatsheet";

const getGuide = (slug) => cached(
  async () => getGuideBySlug(slug),
  ["cheatsheet-reader-guide", slug],
  [CACHE_TAGS.guide(slug)],
  3600
)();

const getList = (slug) => cached(
  async () => listCheatsheets(slug),
  ["cheatsheet-reader-list", slug],
  [CACHE_TAGS.cheatsheets(slug)],
  3600
)();

const getItem = (slug, cheatsheetSlug) => cached(
  async () => getCheatsheet(slug, cheatsheetSlug),
  ["cheatsheet-reader-item", slug, cheatsheetSlug],
  [CACHE_TAGS.cheatsheets(slug)],
  3600
)();

export async function generateMetadata({ params }) {
  const { slug, cheatsheetSlug } = await params;
  try {
    const [guide, cheatsheet] = await Promise.all([getGuide(slug), getItem(slug, cheatsheetSlug)]);
    return {
      title: `${cheatsheet.title} — ${guide.title} | Interview Guides`,
      description: `${cheatsheet.title} cheatsheet for ${guide.title}.`,
    };
  } catch {
    return { title: "Cheatsheet | Interview Guides" };
  }
}

export default async function CheatsheetReaderPage({ params }) {
  const { slug, cheatsheetSlug } = await params;
  let guide;
  let items;
  let cheatsheet;
  try {
    [guide, items, cheatsheet] = await Promise.all([
      getGuide(slug),
      getList(slug),
      getItem(slug, cheatsheetSlug),
    ]);
  } catch {
    notFound();
  }
  const index = items.findIndex((item) => item.slug === cheatsheetSlug);
  if (index === -1) notFound();
  const session = await auth();
  if (session?.user?.id) {
    await connectDB();
    const cheatsheetDoc = await Cheatsheet.findOne({ slug: cheatsheetSlug, guide: guide.id }).lean();
    if (cheatsheetDoc) {
      await CheatsheetView.findOneAndUpdate(
        { user: session.user.id, cheatsheet: cheatsheetDoc._id },
        { $set: { viewedAt: new Date() } },
        { upsert: true }
      );
    }
  }
  return (
    <CheatsheetReader
      guide={{ slug: guide.slug, title: guide.title, number: guide.number }}
      cheatsheet={cheatsheet}
      cheatsheets={items}
      previous={index > 0 ? items[index - 1] : null}
      next={index < items.length - 1 ? items[index + 1] : null}
      sections={guide.sections || []}
    />
  );
}
