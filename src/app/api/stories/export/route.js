import { NextResponse } from "next/server";
import { requireUser } from "@/server/lib/auth";
import { connectDB } from "@/lib/db";
import { Story } from "@/models/Story";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";

export async function GET() {
  try {
    const user = await requireUser();
    await connectDB();
    const stories = await Story.find({ user: user.id }).sort({ updatedAt: -1 }).lean();
    const markdown = stories.map((story) => {
      const names = LEADERSHIP_PRINCIPLES.filter((item) => story.principles.includes(item.id)).map((item) => item.name);
      return `# ${story.title}\n\nContext: ${story.context}\nPrinciples: ${names.join(", ") || "None"}\n\n## Situation\n${story.situation}\n\n## Task\n${story.task}\n\n## Action\n${story.action}\n\n## Result\n${story.result}\n\nMetrics: ${story.metrics}\nMy role: ${story.myRole}\nLessons: ${story.lessons}`;
    }).join("\n\n---\n\n");
    return new NextResponse(markdown, {
      headers: {
        "Content-Type": "text/markdown",
        "Content-Disposition": 'attachment; filename="my-star-stories.md"',
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error?.message || "Forbidden" }, { status: error?.status || 403 });
  }
}
