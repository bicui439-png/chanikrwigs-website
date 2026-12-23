# chanikrwigs.com — rules for Claude

Website of Chani Kramer Wigs Salon (1474 60th St, Brooklyn). Static site, no framework, no npm.

## How the site is made
- `build.py` generates the pages in `docs/`, using the templates in `src/` for some pages (home, collections, wig-care styles). **Never edit generated files directly** — edit `build.py` or `src/`, then run `python3 build.py`. A hook blocks direct edits and re-runs the build after `build.py` or `src/` changes.
- Generated (do not hand-edit): `docs/*.html` except `docs/__forms.html`, every `docs/<folder>/index.html`, `docs/404.html`, `docs/sitemap.xml`, `docs/robots.txt`, `docs/CNAME`, `docs/.nojekyll`.
- Hand-written (edit directly): `build.py`, `src/*`, `docs/js/*.js`, `docs/css/site.css`, `docs/__forms.html`, `docs/_redirects`, `docs/_headers`, `looks.json`, images/fonts/video.
- Hosting: Cloudflare Pages (project "chanikrwigs") publishes `docs/` from GitHub on every push; `main` = live, other branches = previews at <branch>.chanikrwigs.pages.dev. The server code is Cloudflare Pages Functions in `functions/`. There is no build step on the host — the built files must be committed. (Netlify was turned off Nov 23, 2026.)

## Things that must never break
- `/privacy-policy-2/` and `/terms-conditions/` must keep their exact addresses: the 10DLC texting registration points to them. Do not remove the `at("privacy-policy-2", ...)` / `at("terms-conditions", ...)` lines in `build.py` or their lines in `docs/_redirects`.
- `/wigcare/`, `/top4/` and `/top3/` must keep their addresses: the Instagram "Comment WIG" replies link to them.
- `docs/CNAME` must stay `chanikrwigs.com`.
- Booking (`docs/js/book.js`, `docs/js/live.js`) talks to the salon system API on Railway (`/api/v1/website`). It must keep working in all three modes: LIVE (system answers), REQUEST (system down → request emailed via Web3Forms / Netlify Forms), PREVIEW (localhost / previews: example times, nothing sent).
- The Web3Forms key in `docs/js/site.js` is meant to be public (it can only email chani@chanikrwigs.com). Leave it.

## Cache version
CSS/JS links carry `?v=YYYYMMDD<letter>` (set in `build.py`). Bump it whenever `docs/css` or `docs/js` changes, or visitors keep the old files. `/publish-site` does this.

## Publishing
Use `/publish-site`. Always show the owner (Abe) what changed and get his OK before committing or pushing.
