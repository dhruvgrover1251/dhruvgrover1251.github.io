"""Tell IndexNow engines (Bing, Yandex, Seznam, Naver, ...) which pages changed.

Reads the live sitemap and submits URLs whose <lastmod> is within the last
SINCE_DAYS days. Runs after each deploy, so a new or updated post is announced
once, right when it goes live. Google does not use IndexNow; it reads the
sitemap (linked from robots.txt) and Search Console.

Usage: python3 scripts/indexnow.py [--all]
"""
import datetime as dt
import json
import re
import sys
import urllib.request

SITE = "https://dhruvgrover1251.github.io"
HOST = "dhruvgrover1251.github.io"
KEY = "66731cd4f08e486cae3cf4ad12053507"  # public by design: served at /<key>.txt
SINCE_DAYS = 2


def main() -> None:
    xml = urllib.request.urlopen(f"{SITE}/sitemap.xml", timeout=20).read().decode()
    entries = re.findall(r"<loc>(.*?)</loc>\s*<lastmod>(.*?)</lastmod>", xml)
    cutoff = dt.date.today() - dt.timedelta(days=SINCE_DAYS)
    urls = [loc for loc, mod in entries if "--all" in sys.argv or dt.date.fromisoformat(mod[:10]) >= cutoff]
    if not urls:
        print("IndexNow: no recently changed URLs, nothing to submit.")
        return
    body = json.dumps({"host": HOST, "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt", "urlList": urls}).encode()
    req = urllib.request.Request("https://api.indexnow.org/indexnow", data=body,
                                 headers={"Content-Type": "application/json; charset=utf-8"})
    with urllib.request.urlopen(req, timeout=20) as r:
        print(f"IndexNow: HTTP {r.status} for {len(urls)} URL(s):", *urls, sep="\n  ")


if __name__ == "__main__":
    main()
