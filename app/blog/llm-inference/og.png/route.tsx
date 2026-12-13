import { POSTS } from "../../posts";
import { ogImage } from "../../og";

export const dynamic = "force-static";

// Exported as /blog/llm-inference/og.png so GitHub Pages serves it as image/png.
export function GET() {
  return ogImage(POSTS.find((p) => p.slug === "llm-inference")!);
}
