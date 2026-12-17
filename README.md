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
| Sample scorecard | `scorecard.html` | A one-page demo report (Federal Ministry of Education, synthetic data) with RAG verdicts, a 700 KB page-weight chart and the top five fixes with NDS snippets |
| Fix pack | `fixpack.html` | NDS-native guidance (form field, error summary, skip link, masthead, image alt), a 30/60/90-day plan, owner matrix and 20-minute walkthrough |
| Aggregate dashboard | `dashboard.html` | Ten anonymised demo sites: rule distributions, page weight against the line, NDS adoption, no shaming |
| Methodology | `methodology.html` | How a run works, scoring, limits, right of reply, corrections, privacy, public changelog |

Supporting files:

```
assets/css/site.css        Design system and page styles (print CSS included)
assets/js/site.js          Print button, mobile nav, copy-code buttons
assets/fonts/              Inter woff2 (400/500/600), self-hosted
assets/icons/              Favicon
data/sample-audit.json     The audit JSON format, filled with labelled synthetic demo data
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

## Demo data

Every number in the scorecard and dashboard is **synthetic** and labelled as such. No real agency has been audited in this build. The scorecard uses a real agency name only as a stand-in; the reports a real run produces would be shared with that agency before publication.

## How the real product works (summary)

- Reads only public pages: no logins, no private data, no vulnerability scanning, no government access, no procurement.
- Respects robots.txt and rate limits, identifies itself, checks one page per site per run.
- Six checks: Accessibility, Page weight (700 KB line), Speed (Lighthouse mobile 3G), Masthead (banner, HTTPS, .gov.ng), NDS adoption, Content.
- Shares an agency's report with that agency before publishing anything.
- Data as JSON in the repo; no database.

## Design

The visual system is documented in `DESIGN.md`: a Public Notice Wall world for the landing page, Inter plus one ultramarine accent, and a permanent independence line. No coat of arms, no official masthead, no flag kitsch.

## Roadmap

- **v1 (~2 weeks):** audit 3 sites, one-page scorecard, NDS-native fix pack.
- **v2 (~6 weeks):** 10 sites, aggregate dashboard, one generic "apply for a service" workflow prototype built entirely from NDS components, content-operations playbook.

## License

MIT - see `LICENSE`. Inter is licensed under the SIL Open Font License.
