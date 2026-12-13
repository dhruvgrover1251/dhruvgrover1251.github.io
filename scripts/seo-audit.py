"""Audit the built site (out/ or .next-build/) for SEO and GEO problems.

Checks every HTML page for: one <h1>, title and description length, canonical
URL, Open Graph + Twitter image that exists as a real PNG, valid JSON-LD, and
that each blog post is in the sitemap, RSS feed and llms.txt, and that
robots.txt allows search and AI crawlers.

Usage: python3 scripts/seo-audit.py [build_dir]   (exit code 1 if any ERROR)
"""
import json
import re
import sys
from pathlib import Path

SITE = "https://dhruvgrover1251.github.io"
AI_BOTS = ["GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]

root = Path(sys.argv[1] if len(sys.argv) > 1 else "out")
if not root.exists():
    sys.exit(f"{root} not found. Build first: npm run build")

errors, warns = [], []
err = lambda page, msg: errors.append(f"ERROR {page}: {msg}")
warn = lambda page, msg: warns.append(f"warn  {page}: {msg}")

def meta(html, attr, name):
    m = re.search(rf'<meta {attr}="{re.escape(name)}" content="([^"]*)"', html)
    return m.group(1) if m else None

pages = [p for p in root.rglob("*.html") if p.name not in ("404.html", "_not-found.html")]
posts = []
for p in sorted(pages):
    rel = "/" + str(p.relative_to(root)).removesuffix(".html").removesuffix("index").rstrip("/")
    html = p.read_text()
    if rel.startswith("/blog/"):
        posts.append(rel)

    h1 = len(re.findall(r"<h1[\s>]", html))
    if h1 != 1:
        err(rel or "/", f"{h1} <h1> tags (want exactly 1)")

    title = re.search(r"<title>(.*?)</title>", html)
    t = title.group(1) if title else ""
    if not t:
        err(rel or "/", "missing <title>")
    elif len(t) > 70:
        warn(rel or "/", f"title is {len(t)} chars; Google cuts at ~60-70: {t!r}")

    d = meta(html, "name", "description") or ""
    if not d:
        err(rel or "/", "missing meta description")
    elif not 50 <= len(d) <= 170:
        warn(rel or "/", f"description is {len(d)} chars (aim for 50-160)")

    canon = re.search(r'<link rel="canonical" href="([^"]+)"', html)
    want = SITE + (rel if rel else "")
    if not canon:
        err(rel or "/", "missing canonical link")
    elif canon.group(1).rstrip("/") != want.rstrip("/"):
        err(rel or "/", f"canonical {canon.group(1)} != {want}")

    for key, attr in (("og:image", "property"), ("twitter:image", "name")):
        img = meta(html, attr, key)
        if not img:
            err(rel or "/", f"missing {key}")
            continue
        path = root / img.split("?")[0].removeprefix(SITE).lstrip("/")
        if not path.exists():
            err(rel or "/", f"{key} file not in build: {img}")
        elif not path.name.endswith(".png") or path.read_bytes()[:4] != b"\x89PNG":
            err(rel or "/", f"{key} is not a .png file (GitHub Pages would serve the wrong type): {img}")

    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
    if not blocks:
        err(rel or "/", "no JSON-LD structured data")
    for b in blocks:
        try:
            data = json.loads(b)
        except json.JSONDecodeError as e:
            err(rel or "/", f"JSON-LD does not parse: {e}")
            continue
        if rel.startswith("/blog/"):
            graph = data.get("@graph", [data])
            art = next((g for g in graph if g.get("@type") in ("TechArticle", "BlogPosting", "Article")), None)
            if not art:
                err(rel, "post has no Article/BlogPosting/TechArticle JSON-LD")
            else:
                for k in ("headline", "datePublished", "dateModified", "author", "image"):
                    if not art.get(k):
                        err(rel, f"article JSON-LD missing {k}")

    if rel.startswith("/blog/") and 'class="tldr"' not in html:
        warn(rel, "no 'In short' summary box (helps AI answers quote the post)")
    for img in re.findall(r"<img\b[^>]*>", html):
        if 'alt="' not in img:
            warn(rel or "/", f"<img> without alt: {img[:80]}")

def read(name):
    f = root / name
    if not f.exists():
        err(name, "missing from build")
        return ""
    return f.read_text()

sitemap, feed, llms, robots = read("sitemap.xml"), read("feed.xml"), read("llms.txt"), read("robots.txt")
for rel in posts:
    url = SITE + rel
    if f"<loc>{url}</loc>" not in sitemap:
        err(rel, "not in sitemap.xml")
    if url not in feed:
        err(rel, "not in feed.xml")
    if url not in llms:
        err(rel, "not in llms.txt")
if f"Sitemap: {SITE}/sitemap.xml" not in robots:
    err("robots.txt", "does not point to the sitemap")
if re.search(r"Disallow:\s*/\s*$", robots, re.M):
    err("robots.txt", "has a 'Disallow: /' rule")
for bot in AI_BOTS:
    if bot not in robots:
        warn("robots.txt", f"{bot} not listed explicitly")
if not list(root.glob("*.txt")) or not any(re.fullmatch(r"[0-9a-f]{32}\.txt", f.name) for f in root.glob("*.txt")):
    warn("indexnow", "no IndexNow key file at the site root")

print(f"Audited {len(pages)} pages ({len(posts)} blog posts) in {root}/")
for line in errors + warns:
    print(line)
print(f"{len(errors)} error(s), {len(warns)} warning(s)")
sys.exit(1 if errors else 0)
