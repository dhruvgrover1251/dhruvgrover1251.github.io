import { full } from "../code";

export const dynamic = "force-static";

// Exported as /blog/tiny-decoder-kv-cache/tiny_decoder.py so readers can download the whole script.
export function GET() {
  return new Response(full, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
