import { requireAdmin } from "@/server/lib/auth";
import { connectDB } from "@/lib/db";
import { Guide, Section, Question, Cheatsheet } from "@/models";
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    await requireAdmin();
    await connectDB();
    const slug = request.nextUrl.searchParams.get("guide");
    const guideFilter = slug ? { slug } : {};
    const guides = await Guide.find(guideFilter).sort({ number: 1 }).lean();
    const guideIds = guides.map((guide) => guide._id);
    const [sections, questions, cheatsheets] = await Promise.all([
      Section.find({ guide: { $in: guideIds } }).sort({ guide: 1, order: 1 }).lean(),
      Question.find({ guide: { $in: guideIds } }).sort({ guide: 1, section: 1, order: 1 }).lean(),
      Cheatsheet.find({ guide: { $in: guideIds } }).sort({ guide: 1, order: 1 }).lean(),
    ]);
    const guideMap = new Map(guides.map((guide) => [String(guide._id), guide]));
    const sectionMap = new Map(sections.map((section) => [String(section._id), section]));
    const payload = {
      guides: guides.map((guide) => ({
        id: String(guide._id),
        number: guide.number,
        slug: guide.slug,
        title: guide.title,
        group: guide.group,
        description: guide.description,
        status: guide.status,
      })),
      sections: sections.map((section) => ({
        id: String(section._id),
        guideSlug: guideMap.get(String(section.guide))?.slug,
        slug: section.slug,
        title: section.title,
        status: section.status,
        order: section.order,
      })),
      questions: questions.map((question) => ({
        id: String(question._id),
        guideSlug: guideMap.get(String(question.guide))?.slug,
        sectionSlug: sectionMap.get(String(question.section))?.slug,
        order: question.order,
        question: question.question,
        answerMd: question.answerMd,
        hook: question.hook,
        difficulty: question.difficulty,
        tags: question.tags,
        status: question.status,
      })),
      cheatsheets: cheatsheets.map((item) => ({
        id: String(item._id),
        guideSlug: guideMap.get(String(item.guide))?.slug,
        slug: item.slug,
        title: item.title,
        bodyMd: item.bodyMd,
        tags: item.tags,
        status: item.status,
        order: item.order,
      })),
    };
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="interview-guides${slug ? `-${slug}` : ""}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error?.message || "Forbidden" }, { status: error?.status || 403 });
  }
}
