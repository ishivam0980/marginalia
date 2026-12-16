import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import SearchPageClient from "@/components/search/SearchPageClient";
import { searchAll, getSearchFacets } from "@/server/services/search";
import { listGuides } from "@/server/services/guides";
import { auth } from "@/auth";
import { filterSearchStates, getSearchStates } from "@/server/services/user/states";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q : "";
  return {
    title: q ? `Search: ${q} | Interview Guides` : "Search | Interview Guides",
  };
}

export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const q = typeof params?.q === "string" ? params.q : "";
  const guide = typeof params?.guide === "string" ? params.guide : undefined;
  const section = typeof params?.section === "string" ? params.section : undefined;
  const difficulty = typeof params?.difficulty === "string" ? params.difficulty : undefined;
  const status = typeof params?.status === "string" ? params.status : undefined;
  const type = typeof params?.type === "string" ? params.type : "all";
  const page = typeof params?.page === "string" ? Math.max(1, Number(params.page) || 1) : 1;
  const tags = [];
  if (Array.isArray(params?.tag)) tags.push(...params.tag);
  else if (typeof params?.tag === "string") tags.push(params.tag);

  const [content, facets, session] = await Promise.all([
    listGuides(),
    getSearchFacets(guide),
    auth(),
  ]);
  const signedIn = Boolean(session?.user?.id);

  let results = await searchAll({
    q,
    filters: {
      guide,
      section,
      difficulty,
      tags,
      type,
      page,
    },
    limit: 20,
  });

  if (signedIn && status && results.questions.length) {
    const ids = results.questions.map((item) => item.id);
    const allowed = new Set(await filterSearchStates(session.user.id, ids, status));
    results.questions = results.questions.filter((item) => {
      if (status === "not-seen") return !allowed.has(item.id);
      return allowed.has(item.id);
    });
  } else if (signedIn && status) {
    results.questions = [];
  }

  let userStates = {};
  if (signedIn) {
    const ids = results.questions.map((item) => item.id);
    userStates = await getSearchStates(session.user.id, ids);
  }

  const initial = {
    q,
    guide,
    section,
    difficulty,
    status: signedIn ? status : undefined,
    type,
    tags,
    page,
    results,
    total: results.questions.length + results.cheatsheets.length + results.guides.length,
    totalPages: results.meta?.totalPages || 1,
  };

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Library search" title="Search" description="Find questions, answers, guides and cheatsheets." />
      <SearchPageClient
        initial={initial}
        facets={facets}
        groups={content.groups}
        signedIn={signedIn}
        userStates={userStates}
      />
    </PageContainer>
  );
}
