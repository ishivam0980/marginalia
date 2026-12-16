import { ImageResponse } from "next/og";
import { getGuideBySlug } from "@/server/services/guides";

export const alt = "Interview guide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }) {
  const { slug } = await params;
  let title = "Interview Guide";
  try {
    const guide = await getGuideBySlug(slug);
    title = guide.title;
  } catch {}
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f5f0e6", color: "#1f1b16", padding: 72, alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#b4492a", marginBottom: 20 }}>INTERVIEW GUIDES HUB</div>
          <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: "-0.04em" }}>{title}</div>
        </div>
      </div>
    ),
    size
  );
}
