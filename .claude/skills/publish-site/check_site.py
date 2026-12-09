"""Check the built site: every local link/image/script points to a real file,
and the protected addresses are in place. Exits 1 if anything is wrong."""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DOCS = ROOT / "docs"
problems = []

ATTR = re.compile(r'(?:href|src|poster)="([^"]+)"', re.I)
SKIP = ("http:", "https:", "mailto:", "tel:", "sms:", "#", "data:", "javascript:", "//")

pages = list(DOCS.glob("*.html")) + list(DOCS.glob("*/index.html"))
for page in pages:
    html = page.read_text(encoding="utf-8", errors="replace")
    base_root = '<base href="/">' in html
    for url in ATTR.findall(html):
        if url.startswith(SKIP) or "{" in url:
            continue
        clean = url.split("#")[0].split("?")[0]
        if not clean:
            continue
        if clean.startswith("/") or base_root:
            target = DOCS / clean.lstrip("/")
        else:
            target = page.parent / clean
        if target.is_dir() or clean.endswith("/"):
            target = target / "index.html"
        if not target.exists() and not target.with_suffix(".html").exists():
            problems.append(f"{page.relative_to(DOCS)}: broken link -> {url}")

for must in ("privacy-policy-2/index.html", "terms-conditions/index.html", "wigcare/index.html",
             "top4/index.html", "top3/index.html", "index.html", "book.html"):
    if not (DOCS / must).exists():
        problems.append(f"missing docs/{must}")
if (DOCS / "CNAME").read_text().strip() != "chanikrwigs.com":
    problems.append("docs/CNAME is not chanikrwigs.com")

versions = set(re.findall(r"\?v=(\w+)", (ROOT / "build.py").read_text()))
if len(versions) > 1:
    problems.append(f"build.py has mixed cache versions: {sorted(versions)}")

if problems:
    print("Problems found:\n- " + "\n- ".join(problems))
    sys.exit(1)
print(f"OK: {len(pages)} pages checked, no broken links, protected addresses in place.")
