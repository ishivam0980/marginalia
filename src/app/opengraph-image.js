import { ImageResponse } from "next/og";

export const alt = "Interview Guides Hub";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f5f0e6", color: "#1f1b16", padding: 72 }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div style={{ width: 84, height: 84, borderRadius: 18, background: "#b4492a", color: "#fbf8f1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 48, fontWeight: 700 }}>IG</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: "-0.04em" }}>Interview Guides Hub</div>
            <div style={{ fontSize: 28, color: "#5c5346", marginTop: 18 }}>Study the craft. Own the answer.</div>
          </div>
        </div>
      </div>
    ),
    size
  );
}
