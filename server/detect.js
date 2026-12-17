// Pure NDS detection over delivered markup. Runs anywhere: Node, Workers.
const { INTER_PATTERNS, TOKEN_PATTERNS, CLASS_PREFIXES, KNOWN_COMPONENTS } = require("./patterns");

function stripNonMarkup(html) {
  // Code samples and scripts are not delivered UI, so they do not count as
  // NDS adoption. Style blocks stay: tokens live there.
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, " ")
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, " ")
    .replace(/<textarea\b[^>]*>[\s\S]*?<\/textarea>/gi, " ");
}

function collectClassTokens(html) {
  const tokens = new Set();
  const classAttr = /class\s*=\s*["']([^"']+)["']/gi;
  let match;
  while ((match = classAttr.exec(html))) {
    for (const token of match[1].split(/\s+/)) {
      const lower = token.toLowerCase();
      if (CLASS_PREFIXES.some((prefix) => lower.startsWith(prefix))) tokens.add(token);
    }
  }
  return [...tokens];
}

function componentFor(token) {
  const lower = token.toLowerCase().replace(/^nds[-_]+/, "");
  const hits = KNOWN_COMPONENTS.filter(
    (name) => lower === name || lower.startsWith(name + "--") || lower.startsWith(name + "__") || lower.startsWith(name + "-")
  );
  return hits.sort((a, b) => b.length - a.length)[0] || null;
}

// html: the delivered page; cssText: same-origin stylesheets (may be empty).
function detect(html, cssText) {
  const markup = stripNonMarkup(html);
  const styleSource = markup + "\n" + (cssText || "");

  const interEvidence = INTER_PATTERNS.filter((pattern) => pattern.re.test(styleSource)).map((pattern) => pattern.label);

  // RegExp objects with /g keep lastIndex between tests; reset after scanning.
  const tokenFound = new Set();
  for (const pattern of TOKEN_PATTERNS) {
    pattern.re.lastIndex = 0;
    const found = styleSource.match(pattern.re) || [];
    pattern.re.lastIndex = 0;
    for (const token of found) tokenFound.add(token.replace(/[),;'"]+$/, ""));
  }

  const classTokens = collectClassTokens(markup);
  const components = [...new Set(classTokens.map(componentFor).filter(Boolean))].sort();

  const layers = [
    {
      id: "inter",
      label: "Inter typeface",
      status: interEvidence.length ? "pass" : "fail",
      detail: interEvidence.length ? "Inter is requested by the page." : "No Inter request found.",
      evidence: interEvidence,
    },
    {
      id: "classes",
      label: "NDS classes",
      status: classTokens.length ? "pass" : "fail",
      detail: classTokens.length ? classTokens.length + " NDS class name(s) found." : "No nds- class names found.",
      evidence: classTokens.slice(0, 12),
    },
    {
      id: "tokens",
      label: "NDS tokens",
      status: tokenFound.size ? "pass" : "fail",
      detail: tokenFound.size ? tokenFound.size + " token(s) found." : "No --nds-* tokens or data-nds-* attributes found.",
      evidence: [...tokenFound].slice(0, 12),
    },
    {
      id: "components",
      label: "NDS components",
      status: components.length ? "pass" : "fail",
      detail: components.length ? components.length + " component name(s) found." : "No known NDS component names found.",
      evidence: components,
    },
  ];

  const passed = layers.filter((layer) => layer.status === "pass").length;
  const overall = passed === layers.length ? "pass" : passed === 0 ? "fail" : "partial";
  return { layers, overall };
}

module.exports = { detect, stripNonMarkup, collectClassTokens, componentFor };
