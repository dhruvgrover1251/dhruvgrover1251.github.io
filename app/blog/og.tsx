import { ImageResponse } from "next/og";
import type { Post } from "../lib/seo";

export const ogSize = { width: 1200, height: 630 };

// Share card for a post: dark panel, series label, title, author.
export function ogImage(p: Post) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "linear-gradient(135deg, #1a1d25 0%, #111318 60%)", color: "#f4f4f5", fontFamily: "serif" }}>
        <div style={{ display: "flex", gap: 14 }}>
          {["#5b9cf5", "#f0b44c", "#55c48f"].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 28, color: "#c9b9a3", letterSpacing: 3, textTransform: "uppercase", marginBottom: 24 }}>{p.series}</div>
          <div style={{ fontSize: p.title.length > 50 ? 62 : 76, lineHeight: 1.1, fontWeight: 700 }}>{p.title}</div>
        </div>
        <div style={{ fontSize: 30, color: "#a1a1aa" }}>Dhruv Grover · dhruvgrover1251.github.io</div>
      </div>
    ),
    ogSize
  );
}
