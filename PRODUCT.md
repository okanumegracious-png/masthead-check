# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS/JS, self-contained and hostable on GitHub Pages, Netlify or Vercel - the brief allows plain HTML/CSS; no NDS React kit is used because the design direction explicitly excludes the Nigeria design system from this project's own look.

## Users

- Primary: Nigerian citizens, journalists, civil-society researchers and agency web/communications staff who need to know whether a public government website meets the NDS's published rules, and what to fix first.
- Secondary: the audited agency's content, ICT, design and procurement owners who receive the fix pack.

Situation: someone opens a .gov.ng site on a phone, it is slow or hard to use, and there is no public, independent, plain-language account of what is wrong or how to fix it.

## Product Purpose

An independent public-interest observatory that publishes evidence about accessibility, performance, page weight, public security signals, NDS adoption and content quality across Nigerian public websites, then turns full-audit findings into prioritised, NDS-native fix packs. Success means an agency can act on a report in 30/60/90 days and a citizen can understand the verdict in one page.

## Positioning

Permissionless: it reads only public pages - no logins, no private data, no vulnerability scanning, no government access, no WordPress key, no procurement. Standard practice is to share an agency's report with that agency and open a right of reply before publishing; where a report is published from public pages first, the cover says so and the reply stays open. It is permanently independent of NITDA and the NDS team.

## Operating Context

Ops loop: intake form -> audit runbook -> two-person QA -> delivery -> 30/60/90 follow-up. Metrics tracked: reports delivered, meetings, fixes shipped, repeat audits. A public changelog of the methodology is kept. Reports are one page (HTML + PDF) with a fixed cover line: "A citizen-first check of [Agency]'s public website" + date + methodology version.

## Capabilities and Constraints

- Checks: Accessibility (axe-core + manual keyboard/focus/zoom/reflow/form checks, labels, error summary, skip link, alt text), Page weight (total transfer against 700 KB, heaviest assets), Speed (Lighthouse mobile 3G, LCP, clearly marked if not run), Masthead (official masthead presence, HTTPS, .gov.ng), NDS adoption (Inter, tokens/classes/components detected), Content (title, H1, readability, plain-language flags).
- Read-only, one page per site per run, respects robots.txt and rate limits, identifies itself.
- Data is JSON in the repo; no database. Automation via GitHub Actions.
- Roadmap: v1 (~2 weeks) 3 sites + scorecard + fix pack; v2 (~6 weeks) 10 sites + aggregate dashboard + one generic "apply for a service" workflow prototype in NDS components + content-operations playbook.
- The public observatory is a static, registry-driven publication surface. Full audit records are indexed in `data/audits/index.json`; quick markup checks remain a separate dataset under `data/checks/`. The first real full audit is MC-2026-015 (NIMC homepage, 17 December 2026). No repeat full audits or verified trend periods are available yet, so no trend or agency ranking is published.

## Brand Commitments

- Name: Masthead Check. Tagline: "A citizen-first check on Nigeria's public websites."
- Wordmark and palette: Inter plus one accent; no coat of arms, no official masthead, no green-white-green flag kitsch.
- Permanent line: "Independent - not affiliated with NITDA or the NDS team."
- Tone: "Here is what we measured, here is what we did not measure, here is what to do next."
- Inter is supplied in assets/ (400/500/600 woff2); it is the brand face.

## Evidence on Hand

- The concept brief (this request).
- Inter woff2 files in ../assets/.
- One real audit exists: MC-2026-015, NIMC homepage, run 17 December 2026 (`data/audits/nimc-2026-12-17.json`), with the agency's right of reply open. Its report is the sample scorecard.
- The earlier ten-site aggregate dashboard was synthetic and is no longer used for public comparisons. The current observatory lists one full audit and two quick markup checks; no agency responses, testimonials or field benchmarks are yet published.
- This build's confirmed scope: the full public site (observatory landing, published-audit registry, sample scorecard, fix pack, methodology/changelog); the landing offers both primary actions side by side; the sample scorecard is a real audit of a named agency's public homepage, with a plain cover note on review status and right of reply; the observatory reports only published evidence and labels coverage limits.

## Product Principles

1. Measure in public, with methods you can re-run.
2. Name what was not measured as clearly as what was.
3. Rank fixes by impact and effort, and hand over the component that solves them.
4. No shaming: anonymise aggregates, give agencies the report first.
5. Stay independent: no official marks, no government access, no flag kitsch.

## Accessibility & Inclusion

The product audits accessibility, so its own surfaces must model it: keyboard operable, visible focus, semantic landmarks, labelled forms, sufficient contrast, reflow at 320 px, respect for reduced motion.
