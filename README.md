# Masthead Check

**A citizen-first check on Nigeria's public websites.**

An independent, open-source scorecard that tests public Nigerian government websites against the NDS's published rules and turns the results into a prioritised, NDS-native fix pack.

> Independent · not affiliated with NITDA or the NDS team.

- **Live site:** <https://okanumegracious-png.github.io/masthead-check/>
- **Built by:** [thatguygracious](https://github.com/okanumegracious-png) · <okanumegracious@gmail.com>

---

## What is in this repo

A complete, static site (HTML + CSS + a small JS helper) for the Masthead Check project:

| Page | File | What it shows |
|---|---|---|
| Landing | `index.html` | The offer, why the tool is permissionless, what it checks, what you get, the run process, roadmap and intake |
| Sample scorecard | `scorecard.html` | A real one-page audit report (NIMC homepage, 17 December 2026) with RAG verdicts, a 700 KB page-weight chart and the top five fixes with NDS snippets |
| Fix pack | `fixpack.html` | NDS-native guidance (form field, error summary, skip link, masthead, image alt), a 30/60/90-day plan, owner matrix and 20-minute walkthrough; companion to the NIMC report |
| Aggregate dashboard | `dashboard.html` | Ten anonymised **synthetic demo** sites, labelled as such: rule distributions, page weight against the line, NDS adoption, no shaming |
| Methodology | `methodology.html` | How a run works, scoring, limits, right of reply, corrections, privacy, public changelog |

Supporting files:

```
assets/css/site.css        Design system and page styles (print CSS included)
assets/js/site.js          Print button, mobile nav, copy-code buttons
assets/fonts/              Inter woff2 (400/500/600), self-hosted
assets/icons/              Favicon
data/audits/nimc-2026-12-17.json  Audit record behind the real sample scorecard (MC-2026-015) and the JSON format example
tools/                      Helper pages (for example the OG card)
PRODUCT.md                 Product truth (from the brief)
DESIGN.md                  The visual system, tokens and rules
.github/workflows/pages.yml  Deploys the site to GitHub Pages on every push to main
LICENSE                    MIT
```

## Viewing it

Live: <https://okanumegracious-png.github.io/masthead-check/>

Locally, open `index.html` in a browser, or serve the folder for a faithful test (fonts and relative paths):

```sh
npx serve .
```

The scorecard is print-ready: use **Print / save PDF** on the page for an A4 PDF.

## Deploying

Every push to `main` deploys the site with GitHub Actions. Pages must be enabled once:
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Real and demo data

The **sample scorecard is real**: audit MC-2026-015 on the NIMC homepage (`https://nimc.gov.ng/`), run 17 December 2026 with Lighthouse 13.9.0 (mobile, simulated Regular 3G) and a live-browser DOM inspection. `robots.txt` allowed the page (`Allow: /`), the request identified itself as MastheadCheck/1.0, and only that one public page was read. NIMC has not reviewed the report; it was published from public pages after the run with the agency's right of reply open. The figures are in `data/audits/nimc-2026-12-17.json`.

The **aggregate dashboard is still a labelled synthetic demo**: its ten anonymised sites and every figure on that page are invented to show the format, and the page says so. The fix pack is the working companion to the NIMC report.

## How the real product works (summary)

- Reads only public pages: no logins, no private data, no vulnerability scanning, no government access, no procurement.
- Respects robots.txt and rate limits, identifies itself, checks one page per site per run.
- Six checks: Accessibility, Page weight (700 KB line), Speed (Lighthouse mobile 3G), Masthead (banner, HTTPS, .gov.ng), NDS adoption, Content.
- Standard practice is to send an agency's report and fix pack to that agency with a right of reply before publishing. The first real report (NIMC) was published from public pages after the run; its cover states that the agency has not reviewed it and that the right of reply remains open.
- Data as JSON in the repo; no database.

## Design

The visual system is documented in `DESIGN.md`: a Public Notice Wall world for the landing page, Inter plus one ultramarine accent, and a permanent independence line. No coat of arms, no official masthead, no flag kitsch.

## Roadmap

- **v1 (~2 weeks):** audit 3 sites, one-page scorecard, NDS-native fix pack.
- **v2 (~6 weeks):** 10 sites, aggregate dashboard, one generic "apply for a service" workflow prototype built entirely from NDS components, content-operations playbook.

## License

MIT - see `LICENSE`. Inter is licensed under the SIL Open Font License.
