# Masthead Check - Design

<!-- Development document. Not shipped to the browser. -->

World: **Civic observatory** - a calm, evidence-led research interface with clear data hierarchy, readable report surfaces, transparent coverage notes and restrained green accents. The interface should feel like a public-interest data publication, not a pasted notice wall or generic SaaS admin.

## Direction contract (record)

- **THESIS:** A public-interest audit posted in public like an agency circular - refusing the SaaS-dashboard landing that this category always ships.
- **OWN-WORLD:** Warm paper notices on a cool plaster wall, staple dots and masking tape, ultramarine ink used as a field colour, Inter set in a tight editorial scale, red/amber/green reserved for status.
- **STORY:** A visitor understands in one viewport that this is an independent check of Nigerian public websites, sees a sample verdict, and can either read the scorecard or request an audit.
- **FIRST VIEWPORT:** A large tilted notice carrying the headline, one-line offer and two actions ("See a sample scorecard", "Request an audit"), a smaller scorecard notice beside it, a stamped independence notice below, and a pinned strip of facts along the wall floor.
- **FORM:** Rolled direction, candidate 5 of 7 grounded worlds (public notice board), seed: `51836117a7dc8e90`. Raised by declined challengers: panel sequence (azulejo), ruled measurement rows (forge), repeated-instrument comparability (VU meter), full-field composition (tropicália), one accent at full commitment (single-hue program). Competitive challenger: hand-drawn zine explainer (kept for its clarity; not borrowed as clothes).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Tokens

### Colour

| Token | Value | Role |
|---|---|---|
| `--ink` | `#16151a` | Text, dark fields, footer, buttons |
| `--ink-2` | `#3d3b45` | Secondary text |
| `--muted` | `#6b6875` | Captions, meta (4.9:1 on paper) |
| `--faint` | `#6e6b77` | Index numerals, quiet labels |
| `--paper` | `#ffffff` | Interior page cards |
| `--canvas` | `#f7f6f2` | Interior page ground |
| `--canvas-2` | `#efede6` | Recessed fills, chips |
| `--line` | `#e3e0d8` | Hairlines |
| `--line-strong` | `#c9c5ba` | Emphasised rules |
| `--accent` | `#3b2fe0` | Ultramarine - the one accent |
| `--accent-ink` | `#2a20b8` | Accent text on light |
| `--accent-tint` | `#edebff` | Accent fields |
| `--pass` / tint | `#177245` / `#e7f4ec` | Rule passes |
| `--warn` / tint | `#a85a00` / `#fdf1e0` | Needs attention |
| `--fail` / tint | `#b3261e` / `#fcedec` | Rule fails |
| `--skip` / tint | `#6b6875` / `#eeece7` | Not run |
| Wall ground | `#e7e6ea` + SVG fractal-noise grain | Notice wall |
| Notice paper | `#fbf9f2` | Pasted sheets |
| Tape | `rgba(228,221,199,.94)` | Masking tape |

Status colours never decorate: they only carry pass / attention / fail / not-run.

### Type

- One family: **Inter** (self-hosted woff2, weights 400/500/600), `"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif` fallback. The brief pins Inter; no second family.
- Mono for code and measurement: `ui-monospace, "Cascadia Code", "SF Mono", Menlo, Consolas, monospace`.
- Scale: display `clamp(38px, 5.2vw, 68px)` / track `-0.04em` / line-height `1.0`; H2 `clamp(26px, 3vw, 36px)`; H3 16-17px; body 16px/1.6; small 14px; micro 12px.
- Headings use 600, never 700+: the face has three weights on hand, and 600 with tight tracking is the brand voice.
- Body measure 62-78ch; report prose capped near 800px.

### Space, shape, depth

- Page gutter 24px, container 1160px.
- Section rhythm: 72px interior, 34px between wall notices.
- Radius: 14px cards, 8px small, 999px chips.
- Shadows are offset with soft blur (`0 18px 32px -18px`), never zero-offset coloured halos.
- Notices are tilted -0.35deg / +0.4deg; the tilt is removed at mobile widths where it would clip.

## Components

- **Topbar** - ink strip with the permanent independence line; methodology version and changelog.
- **Nav** - sticky paper bar, wordmark (mast bar + check in a rounded square), five links, one primary action, mobile menu via `data-nav-toggle`.
- **Notice** - pasted sheet: 1px warm border, inset highlight, offset shadow, two staple dots, optional tape. Modifiers: tilt, wide, small, plain, stamp, hero.
- **Stamp** - rotated outlined caps in accent or fail red ("Independent", "Not official", "v1").
- **Chip / status tile / RAG** - pill labels; RAG dot + word; status tiles for report verdicts.
- **Report** - cover (title formula, date, methodology version, independence line) + verdict band + rule rows + bar chart with 700 KB threshold + ranked fix list + measured/not-measured columns.
- **Panel** - dashboard cards with stacked distribution bars, dot plots, repeated bar rows, and an anonymised site table.
- **Side nav / prose** - methodology and fix pack reading surfaces.
- **Plan columns, owner matrix, agenda** - the fix pack's operational pieces.
- **Code block** - dark ink panel with mono snippets and a copy button.

## Rules

1. One accent. Ultramarine is a field colour, never a sprinkle; status colours are separate and earned.
2. Paper on wall, not card on beige: the notice is the page, not a rounded card floating on a background.
3. No official marks: no coat of arms, no NDS masthead, no flag kitsch. The independence line is permanent in the topbar and footer.
4. Every figure states what it does not measure; "not run" is a first-class outcome, never a guess.
5. Numbers are tabular; code is mono; prose is Inter.
6. Synthetic data is labelled on every demo surface.
7. Motion is a settle, not a show: hover lifts, focus rings, reduced-motion respected.

## Accessibility

Keyboard operable, visible `:focus-visible` rings, semantic landmarks, skip link on every page, labelled charts by heading, table headers scoped, 320px reflow, reduced-motion support. Text contrast targets WCAG AA (muted on paper ≥4.5:1; status tints carry dark status text).

## Detector notes

Run: `impeccable detect --json <pages> assets/css/site.css` and `impeccable detect <served pages>`.

- `overused-font` (Inter): waived in `.impeccable/config.json` - brand font pinned by the brief.
- `cream-palette`: addressed by moving the wall to a cool plaster `#e7e6ea`; the warm values that remain are paper and tape, not the page ground.
- `repeating-gradient`: replaced by an SVG fractal-noise grain on the wall and a dotted hatch for "not run".
- `side-tab`: removed from the side nav and the changelog.
- `skipped-heading`: dashboard panel titles promoted to H2.
- `nested-cards`: report internals flattened (verdict cells, chart, fixes, list cards); the two remaining instances are the callout and independence note inside the report, kept deliberately as document semantics.
- `line-length`: prose is capped at 70ch; remaining notes come from data tables and code snippets, which are intentionally wider and scroll inside their wrappers. `text-wrap: pretty` is set on body copy.
