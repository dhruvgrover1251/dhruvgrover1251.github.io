---
name: seo-geo
description: Search and AI-answer visibility for Dhruv's portfolio and blog (dhruvgrover1251.github.io). Use when writing, editing or publishing a blog post, changing page titles/metadata, adding a page, asking how to rank higher on Google or get cited by ChatGPT, Perplexity, Claude, Copilot or Google AI Overviews, or running an SEO/GEO audit of the site.
---

# SEO and GEO for this site

Goal: every page gets crawled and indexed fast, ranks for the questions it answers, and gets quoted with a link in AI answers (GEO = generative engine optimization). The site is a Next.js static export on GitHub Pages; all SEO plumbing is generated from code, so most work is keeping the data right.

## What actually moves the needle (evidence, Dec 2026)

Use these, in this order. Sources are listed at the end so claims can be rechecked.

1. **Be retrieved first.** AI engines cite pages their search step ranks high: ChatGPT cites ~44% of the pages it ranks #1 and ~3.5% of those ranked 11-20 (arXiv 2610.15033). So normal SEO (indexing, relevance, links) is the foundation of GEO.
2. **Match the question.** The strongest on-page predictors of AI citations are how well the **title** and the **single best paragraph** match the query: about +14% and +15.5% citations per standard deviation (same study). Write titles as the thing people search ("LLM inference explained: prefill, decode and the KV cache"), and make sure one paragraph answers that question directly in 2-4 sentences.
3. **Original, first-hand, specific content.** Google's AI-features guide says unique, non-commodity content matters more than any technical trick. Use real numbers, worked examples, your own experience (e.g. "the BERT NER models I use for PII redaction at work").
4. **State facts with evidence, don't hedge.** Hedged language and claims without numbers lower citation odds (ACM "What Gets Cited"). Give the number and how it was computed.
5. **Keep it fresh and dated honestly.** Recent timestamps help citation; Google uses sitemap `lastmod` only if it matches real changes. Bump `updated` in `posts.ts` only on a significant content change.
6. **Short summary up top.** A summary box had a small positive effect; each post has an "In short" box. Keep it 3-4 factual sentences.
7. **Be crawlable by everyone.** robots.txt allows Google, Bing and AI bots (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended, ...). Bing's index feeds Copilot and partly ChatGPT search, so Bing matters, and IndexNow reaches it on every deploy.

Things that do **not** help (don't spend time on them): FAQ blocks, author boxes and extra schema had no within-site effect on AI citations; Google ignores `llms.txt` and the `keywords` meta tag; Google's sitemap ping endpoint is gone (404 since 2024); daily resubmits or "pinging" unchanged pages do nothing; mass-producing pages for query variations is spam under Google's scaled-content policy. Structured data is still worth having for rich results and author clarity, and `llms.txt` is cheap, so both stay, but never expect them to rank anything on their own.

## Where things live

| What | File |
| --- | --- |
| Site identity, author, profiles | `app/lib/site.ts` (`SITE_URL`, `AUTHOR`, `SITE_DESCRIPTION`) |
| Metadata + JSON-LD builders | `app/lib/seo.tsx` (`postMetadata`, `postJsonLd`, `homeJsonLd`, `blogJsonLd`, `JsonLd`) |
| Post list (drives sitemap, RSS, llms.txt, blog index) | `app/blog/posts.ts` |
| Sitemap / robots / RSS / llms.txt | `app/sitemap.ts`, `app/robots.ts`, `app/feed.xml/route.ts`, `app/llms.txt/route.ts` |
| Share images (1200×630 PNG) | `app/blog/og.tsx`, `app/blog/<slug>/og.png/route.tsx`, `app/og.png/route.tsx` |
| IndexNow (Bing, Yandex, ...) | `scripts/indexnow.py`, `indexnow` job in `.github/workflows/deploy.yml`, key file in `public/` |
| Audit | `scripts/seo-audit.py` |

## Adding or updating a blog post

1. **Pick the question first.** Write down the exact question a reader would type. The title should contain its key terms in natural words (under ~65 characters if possible).
2. **Add the entry to `app/blog/posts.ts`**: `slug`, `series`, `title`, `description` (one plain sentence, 120-160 chars, says what the reader learns), `date` (YYYY-MM-DD), `dateLabel`, `tags`. For an update to an existing post, set `updated: "YYYY-MM-DD"` instead of changing `date`.
3. **Create `app/blog/<slug>/page.tsx`** following the existing posts:
   - `export const metadata = postMetadata(post);`
   - `<JsonLd data={postJsonLd(post, { about: [...], prerequisite, partOf })} />` as the first child of `<article>`. `about` = 2-4 real topic names.
   - Header with series, `<h1>` (exactly one per page), dek, byline.
   - An `<aside className="tldr">` "In short" box: 3-4 sentences, each a self-contained fact with a number where possible. This is what AI answers lift.
   - `h2` headings phrased like the sub-questions people ask ("Why is decode memory-bound?").
   - The first paragraph under each heading answers that heading directly, then explains.
   - All key facts must be in the prose, not only inside interactive figures (crawlers read server-rendered text).
   - Link to related posts on this site (prerequisite / next part) with descriptive anchor text.
4. **Copy `app/blog/<other-slug>/og.png/route.tsx`** to the new slug and change the slug string.
5. **Write like a person**: run the `humanizer` skill on the prose. No filler, no stock AI phrases, no em dashes.
6. **Build and audit** (see below). Fix every ERROR. Read the warnings.
7. **Mobile check**: the site is read mostly on phones. Screenshot at 390px wide; no sideways page scroll; wide SVG figures go inside `<Wide>` from `components/kit.tsx`; tap must work wherever hover does.
8. **Publish**: commit and push to `main`. The deploy workflow builds, deploys and then runs IndexNow for URLs whose `lastmod` changed.
9. **After it's live**, tell the user to:
   - Google Search Console → URL Inspection → paste the post URL → Request indexing.
   - Share the post on LinkedIn (and where it fits: Hacker News, r/MachineLearning, a relevant newsletter). Links from real sites are what get a new domain ranked and retrieved by AI search.
   - Optionally cross-post to dev.to/Medium with the canonical URL set to the post on this site.

## Running the audit

```bash
# If `next dev` is running, build into a separate dir so the two don't collide:
NEXT_DIST_DIR=.next-build npm run build && python3 scripts/seo-audit.py .next-build
# Otherwise:
npm run build && python3 scripts/seo-audit.py out
```

Then validate one post's structured data with Google's Rich Results Test (https://search.google.com/test/rich-results) once it is live.

## Periodic review (monthly is plenty; no daily job is needed)

Indexing does not decay day to day, and nothing needs to be re-pinged on a schedule. Once a month, or when the user asks:

1. Run the audit.
2. In Search Console → Pages: anything "Discovered/Crawled - currently not indexed"? Usually means thin content or no inbound links; improve the post or get it linked.
3. Search Console → Performance: queries with impressions but low CTR → rewrite that post's title/description to match the query wording.
4. Bing Webmaster Tools → AI Performance / Search Performance: same idea for Copilot and Bing.
5. Ask ChatGPT, Perplexity and Claude (with web search on) a question only the post answers; note whether it is cited.
6. Update any post whose facts changed, and set `updated` in `posts.ts`.

## One-time setup the user must do (Claude can't, it needs their Google/Microsoft login)

- **Google Search Console**: add property `https://dhruvgrover1251.github.io/` (URL prefix). Verify with the HTML-tag method: give Claude the `content` value and add it as `verification: { google: "<value>" }` in `app/layout.tsx` metadata. Then submit `sitemap.xml`. Make sure the site isn't excluded from "Search generative AI features".
- **Bing Webmaster Tools**: "Import from Google Search Console". (Verification via the same import.) Add `verification.other["msvalidate.01"]` if asked for a meta tag.
- **Custom domain (optional)**: a domain the user owns keeps its authority if hosting changes. If added, update `SITE_URL`, the IndexNow script and `public/CNAME`.

## Sources

- Google, "Optimizing for generative AI features on Google Search" (developers.google.com/search/docs/fundamentals/ai-optimization-guide)
- Google, "AI features and your website"; "Article structured data"; "Sitemaps ping endpoint is going away" (2023)
- arXiv 2610.15033, "What Drives AI Citations? Content, Retrieval and Model Knowledge in GEO" (158k answers, 468k citations)
- ACM, "What Gets Cited: Competitive GEO in AI Answer Engines"
- indexnow.org FAQ; OpenAI and Microsoft docs on OAI-SearchBot and Bing/Copilot grounding
