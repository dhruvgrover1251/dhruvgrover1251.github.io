import { ogImage } from "../blog/og";

export const dynamic = "force-static";

// Share image for the home page.
export function GET() {
  return ogImage({ slug: "", series: "Machine Learning Engineer · Prodigal", title: "Dhruv Grover", description: "", date: "", dateLabel: "", tags: [] });
}
