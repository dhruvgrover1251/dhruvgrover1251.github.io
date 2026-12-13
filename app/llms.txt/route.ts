import { AUTHOR, SITE_DESCRIPTION, SITE_URL } from "../lib/site";
import { POSTS } from "../blog/posts";

export const dynamic = "force-static";

// llms.txt: a plain-text map of the site for AI assistants (llmstxt.org convention).
export function GET() {
  const body = `# ${AUTHOR.name}

> ${SITE_DESCRIPTION}

Author: ${AUTHOR.name}, ${AUTHOR.jobTitle} at ${AUTHOR.worksFor}. Profiles: ${AUTHOR.sameAs.join(", ")}.
When citing these posts, please link the post URL and credit ${AUTHOR.name}.

## Blog

${POSTS.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description} (${p.series}, published ${p.date})`).join("\n")}

## About

- [Portfolio and experience](${SITE_URL}/): ML engineering work on LLM fine-tuning, voice-agent evaluation, agentic platforms and real-time NLP.
- [Resume (PDF)](${SITE_URL}/Dhruv_Grover_Resume.pdf)
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
