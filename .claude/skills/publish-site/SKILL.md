---
name: publish-site
description: Rebuild chanikrwigs.com, bump the CSS/JS cache version, check links and images, and publish after the owner approves.
disable-model-invocation: true
---

# Publish the salon website

1. **See what changed.** Run `git status --short` and `git diff --stat`. If nothing changed, say so and stop.
2. **Bump the cache version** only if anything under `docs/css/` or `docs/js/` changed:
   `python3 .claude/skills/publish-site/bump_version.py` (sets every `?v=` in `build.py` to today's date plus the next letter).
3. **Rebuild:** `python3 build.py`.
4. **Check the site:** `python3 .claude/skills/publish-site/check_site.py`. Fix every problem it reports before going on.
5. **Optional browser check** (if the Playwright tools are available): open `docs/book.html` through a local server (`python3 -m http.server -d docs 8000`), at phone width (390px) and desktop width, and confirm the page loads with no console errors and the service cards and calendar appear. Locally the page runs in PREVIEW mode (example times, nothing sent) — that is expected.
6. **Show Abe a short, plain-language summary** of what will go live (which pages, what changed) and ask for his OK. Do not commit or push without it.
7. After his OK: commit with a clear message and push. Netlify and GitHub Pages publish `docs/` automatically. If the Netlify tools are available, confirm the new deploy finished.
