# Masthead Check

**Nigeria's independent public-sector digital quality observatory.**

Masthead Check is an independent, open-source, public-interest observatory documenting the quality of Nigeria's public digital services. It publishes evidence-led assessments, tracks repeat observations where comparable data exists, explains measurement limits and identifies practical opportunities to improve the services people rely on.

Website checks and audits are methods the observatory uses; they are not the project's identity. The long-term purpose is to build a transparent public record of public digital service quality and progress.

> Independent · not affiliated with NITDA or the NDS team.

- **Live site (Cloudflare):** <https://masthead-check.masthead-check.workers.dev/>
- **GitHub Pages mirror:** <https://okanumegracious-png.github.io/masthead-check/>
- **Built by:** [thatguygracious](https://github.com/okanumegracious-png) · <okanumegracious@gmail.com>

---

## What is in this repo

A public-facing observatory site and its assessment tools (HTML, CSS and JavaScript). The website presents the public record, methodology, institutional assessments and remediation guidance. The quick-check workflow is one input into that wider observatory—not a substitute for a full assessment or a measure of the entire public sector.

| Page | File | What it shows |
|---|---|---|
| Landing | `index.html` | Observatory positioning, first-audit evidence, measurement scope and quick-check entry point |
| Sample scorecard | `scorecard.html` | A real one-page audit report (NIMC homepage, 17 December 2026) with RAG verdicts, a 700 KB page-weight chart and the top five fixes with NDS snippets |
| Fix pack | `fixpack.html` | NDS-native guidance (form field, error summary, skip link, masthead, image alt), a 30/60/90-day plan, owner matrix and 20-minute walkthrough; companion to the NIMC report |
| Public observatory | `dashboard.html` | Published full audits and quick markup checks, searchable registry, evidence summaries and explicit trend coverage limits |
| Methodology | `methodology.html` | How a run works, scoring, limits, right of reply, corrections, privacy, public changelog |
| Check a website | `check.html` | The live NDS check: paste a URL, and the published results the audit workflow commits |

Supporting files:

```
assets/css/site.css        Design system and page styles (print CSS included)
assets/js/site.js          Print button, mobile nav, copy-code buttons
assets/js/check.js         Live check form (endpoint, or the GitHub queue fallback)
assets/js/check-render.js  Shared result-card renderer
assets/fonts/              Inter woff2 (400/500/600), self-hosted
assets/icons/              Favicon
data/audits/nimc-2026-12-17.json  Audit record behind the real sample scorecard (MC-2026-015) and the JSON format example
data/checks/               Live-check results committed by the audit workflow
server/                    Check core shared by every adapter (detection, robots, pipeline)
worker/index.js            Cloudflare Worker adapter (+ wrangler.toml)
wrangler.site.toml         Cloudflare static-assets deploy config (the production site)
api/check.js               Vercel adapter
netlify/functions/check.js  Netlify adapter
scripts/                   Site build and the GitHub issue audit runner
tools/                     Helper pages (for example the OG card)
PRODUCT.md                 Product truth (from the brief)
DESIGN.md                  The visual system, tokens and rules
.github/workflows/pages.yml        Deploys the site to GitHub Pages on every push to main
.github/workflows/audit-issue.yml  Runs the NDS check for an "Audit request" issue
LICENSE                    MIT
```

## Viewing it

Live: <https://masthead-check.masthead-check.workers.dev/>

Locally, open `index.html` in a browser, or serve the folder for a faithful test (fonts and relative paths):

```sh
npx serve .
```

The scorecard is print-ready: use **Print / save PDF** on the page for an A4 PDF.

## Deploying

Production runs on **Cloudflare Workers static assets** (`wrangler.site.toml`, worker `masthead-check`) at <https://masthead-check.masthead-check.workers.dev/>. Build the public site into `dist/` and deploy:

```sh
node scripts/build-site.js
npx wrangler deploy -c wrangler.site.toml
```

The live check API is a separate Cloudflare Worker (`masthead-check-api`, `wrangler.toml`): `npx wrangler deploy` from the repo root. The site's landing page points `data-api` at `https://masthead-check-api.masthead-check.workers.dev/api/check`.

Every push to `main` also deploys a mirror to GitHub Pages with GitHub Actions (the build there copies the same pages, assets and `data/` registries).

## The live check

One shared pipeline in `server/` fetches one public page - respecting robots.txt, identifying itself, capped at 2 MB - and detects the NDS layers (Inter, tokens, classes, components). Three adapters can run it:

- **Cloudflare Worker (recommended):** `worker/index.js`. Deploy with `npx wrangler login && npx wrangler deploy`, then set the landing page's `data-api` to `https://<worker-host>/api/check`.
- **Vercel:** `api/check.js`.
- **Netlify:** `netlify/functions/check.js` (see `netlify.toml`).

**No server at all?** The site falls back to a GitHub Actions queue: the form opens a prefilled issue, `.github/workflows/audit-issue.yml` runs the same check, commits the result to `data/checks/` and replies with a result link (`check.html?site=<host>`). That is the path GitHub Pages uses.

Locally, `node server/dev-server.js` serves the site and `/api/check` on <http://localhost:4322>.

## Real and demo data

The **sample scorecard is real**: audit MC-2026-015 on the NIMC homepage (`https://nimc.gov.ng/`), run 17 December 2026 with Lighthouse 13.9.0 (mobile, simulated Regular 3G) and a live-browser DOM inspection. `robots.txt` allowed the page (`Allow: /`), the request identified itself as MastheadCheck/1.0, and only that one public page was read. NIMC has not reviewed the report; it was published from public pages after the run with the agency's right of reply open. The figures are in `data/audits/nimc-2026-12-17.json`.

The **public observatory** is driven by `data/audits/index.json` and the published quick-check index. It currently contains one full audit and two quick markup checks. It does not publish comparative rankings or time trends until there are enough comparable repeat audits.

## How the observatory works (summary)

- Reads only public pages: no logins, no private data, no vulnerability scanning, no government access, no procurement.
- Respects robots.txt and rate limits, identifies itself, checks one page per site per run.
- Six checks: Accessibility, Page weight (700 KB line), Speed (Lighthouse mobile 3G), Masthead (banner, HTTPS, .gov.ng), NDS adoption, Content.
- Standard practice is to send an agency's report and fix pack to that agency with a right of reply before publishing. The first real report (NIMC) was published from public pages after the run; its cover states that the agency has not reviewed it and that the right of reply remains open.
- Data as JSON in the repo; no database.

## Design

The visual system is documented in `DESIGN.md`: a civic-observatory interface, evidence-first layouts, restrained forest-green accents and a permanent independence line. No coat of arms, no official masthead, no flag kitsch.

## Current published record and roadmap

- Current published record: one full NIMC audit and two quick markup checks.
- Next: establish a repeat-audit schedule, store comparable snapshots, and publish verified change over time.
- Then: broaden agency coverage, add transparent filters and agency response tracking, and expand remediation guidance.

## License

MIT - see `LICENSE`. Inter is licensed under the SIL Open Font License.
