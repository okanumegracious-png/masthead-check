// Markers used by the live NDS adoption check.
//
// These are HEURISTIC, markup-based markers, not the NDS's own API. The NDS is
// detected the way the methodology describes it: Inter, tokens, classes and
// components as they appear in the delivered HTML and CSS. Update this file
// when the NDS publishes new naming, and bump METHODOLOGY_VERSION.

const METHODOLOGY_VERSION = "live-nds-1";

// Inter, wherever it is requested.
const INTER_PATTERNS = [
  { id: "font-face", label: "@font-face for Inter", re: /@font-face[^}]*?font-family\s*:\s*['"]?Inter\b/is },
  { id: "font-family", label: "font-family: Inter", re: /font-family\s*:\s*[^;}]*\bInter\b/i },
  { id: "google-fonts", label: "Google Fonts request for Inter", re: /fonts\.googleapis\.com\/css[^"')\s]*Inter/i },
  { id: "font-file", label: "Inter font file", re: /(?:url\(|href=)["']?[^"')]*[\/-]inter[^"')]*\.(?:woff2?|ttf|otf)/i },
];

// CSS custom properties and data attributes that carry NDS design tokens.
const TOKEN_PATTERNS = [
  { id: "css-var", label: "--nds-* custom property", re: /--nds-[a-z0-9-]+/gi },
  { id: "data-attr", label: "data-nds-* attribute", re: /data-nds-[a-z0-9-]+/gi },
];

// Class-name prefixes that belong to the NDS.
const CLASS_PREFIXES = ["nds-", "nds__", "nds-"];

// Class prefixes that map to a named NDS component.
const KNOWN_COMPONENTS = [
  "accordion", "alert", "back-link", "badge", "banner", "breadcrumb", "button",
  "card", "checkbox", "date-input", "error-summary", "fieldset", "file-upload",
  "footer", "form-field", "header", "hint", "input", "label", "masthead", "modal",
  "nav", "pagination", "panel", "radio", "select", "skip-link", "summary",
  "table", "tabs", "tag", "textarea",
];

// What this check does not do, shown with every result.
const NOT_CHECKED = [
  "Accessibility, keyboard and screen-reader behaviour",
  "Speed, Lighthouse and Core Web Vitals",
  "Full page weight across every asset",
  "Pages other than the one you entered",
  "Back-end code or procurement",
];

module.exports = {
  METHODOLOGY_VERSION,
  INTER_PATTERNS,
  TOKEN_PATTERNS,
  CLASS_PREFIXES,
  KNOWN_COMPONENTS,
  NOT_CHECKED,
};
