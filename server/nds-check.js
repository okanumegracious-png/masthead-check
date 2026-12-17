// Core of the live NDS adoption check: one public page, fetched politely,
// inspected for NDS markers. Framework-free so it runs on Vercel, Netlify or
// the local dev server.
//
// Safety rules: http(s) only, no private/loopback hosts, redirects re-checked
// hop by hop, robots.txt respected, short timeout, capped response size, and a
// user agent that identifies the tool.

const dns = require("node:dns").promises;
const net = require("node:net");
const {
  METHODOLOGY_VERSION,
  INTER_PATTERNS,
  TOKEN_PATTERNS,
  CLASS_PREFIXES,
  KNOWN_COMPONENTS,
  NOT_CHECKED,
} = require("./patterns");

const BOT_NAME = "MastheadCheckBot";
const USER_AGENT =
  "MastheadCheckBot/0.1 (+https://okanumegracious-png.github.io/masthead-check/; independent NDS adoption check)";
const TIMEOUT_MS = Number(process.env.CHECK_TIMEOUT_MS || 8000);
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const MAX_ROBOTS_BYTES = 64 * 1024;

class CheckError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status || 400;
  }
}

function isPrivateIp(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (net.isIPv6(address)) {
    const a = address.toLowerCase();
    if (a === "::" || a === "::1") return true;
    if (a.startsWith("fe80") || a.startsWith("fc") || a.startsWith("fd")) return true;
    const mapped = a.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateIp(mapped[1]);
  }
  return false;
}

async function assertPublicUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || "").trim());
  } catch {
    throw new CheckError("invalid_url", "That does not look like a web address. Try https://agency.gov.ng");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new CheckError("invalid_scheme", "Only http and https addresses can be checked.");
  }
  if (url.username || url.password) {
    throw new CheckError("invalid_url", "Remove the username or password from the address.");
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || /\.(localhost|local|internal|home\.arpa)$/.test(host)) {
    throw new CheckError("blocked_host", "That address points to a private network, so it cannot be checked.");
  }
  let addresses;
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new CheckError("dns_failed", "That domain could not be found.");
  }
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) {
    throw new CheckError("blocked_host", "That address points to a private network, so it cannot be checked.");
  }
  return url;
}

async function fetchLimited(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, ...(options && options.headers) },
    });
  } catch (error) {
    if (error && error.name === "AbortError") {
      throw new CheckError("timeout", "The site took too long to answer. Try again later.", 504);
    }
    throw new CheckError("fetch_failed", "The site could not be reached. Check the address and try again.", 502);
  } finally {
    clearTimeout(timer);
  }
}

// Minimal robots.txt reader: a named group for our bot wins over "*",
// the longest matching rule wins, and Allow beats Disallow on a tie.
function robotsPathMatches(pattern, path) {
  if (!pattern) return false;
  const anchored = pattern.endsWith("$");
  const core = anchored ? pattern.slice(0, -1) : pattern;
  const regex = new RegExp(
    "^" + core.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : "")
  );
  return regex.test(path);
}

async function robotsAllows(origin, path) {
  let res;
  try {
    res = await fetchLimited(origin + "/robots.txt", { redirect: "follow" });
  } catch {
    return true; // no reachable robots.txt means no restrictions we can read
  }
  if (!res.ok) return true;
  const text = (await res.text()).slice(0, MAX_ROBOTS_BYTES);

  const groups = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, "").trim();
    if (!line) continue;
    const match = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!match) continue;
    const key = match[1].toLowerCase();
    const value = match[2].trim();
    if (key === "user-agent") {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
    } else if ((key === "allow" || key === "disallow") && current) {
      current.rules.push({ allow: key === "allow", path: value });
    }
  }

  const bot = BOT_NAME.toLowerCase();
  const named = groups.filter((g) =>
    g.agents.some((a) => a !== "*" && a.split("/")[0].trim() && bot.startsWith(a.split("/")[0].trim()))
  );
  const use = named.length ? named : groups.filter((g) => g.agents.includes("*"));
  if (!use.length) return true;

  let winner = null;
  for (const rule of use.flatMap((g) => g.rules)) {
    if (!robotsPathMatches(rule.path, path)) continue;
    if (!winner || rule.path.length > winner.path.length || (rule.path.length === winner.path.length && rule.allow)) {
      winner = rule;
    }
  }
  return winner ? winner.allow : true;
}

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
      if (CLASS_PREFIXES.some((p) => lower.startsWith(p))) tokens.add(token);
    }
  }
  return [...tokens];
}

function componentFor(token) {
  const lower = token.toLowerCase().replace(/^nds[-_]+/, "");
  const hits = KNOWN_COMPONENTS.filter((c) => lower === c || lower.startsWith(c + "--") || lower.startsWith(c + "__") || lower.startsWith(c + "-"));
  return hits.sort((a, b) => b.length - a.length)[0] || null;
}

function detect(html, cssText) {
  const markup = stripNonMarkup(html);
  const styleSource = markup + "\n" + (cssText || "");

  const interEvidence = INTER_PATTERNS.filter((p) => p.re.test(styleSource)).map((p) => p.label);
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

  const passed = layers.filter((l) => l.status === "pass").length;
  const overall = passed === layers.length ? "pass" : passed === 0 ? "fail" : "partial";
  return { layers, overall };
}

// Same-origin stylesheets up to 3 files / 200 KB each. Tokens and @font-face
// usually live there, and third-party CSS is left alone on purpose.
async function fetchStylesheets(baseUrl, html) {
  const links = [];
  const tagRe = /<link\b[^>]*>/gi;
  let match;
  while ((match = tagRe.exec(html))) {
    const tag = match[0];
    if (!/rel\s*=\s*["']?stylesheet/i.test(tag)) continue;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!href) continue;
    try {
      const u = new URL(href[1], baseUrl);
      if (u.origin === baseUrl.origin && (u.protocol === "http:" || u.protocol === "https:")) links.push(u);
    } catch {
      /* ignore a broken href */
    }
  }
  const unique = [...new Map(links.map((u) => [u.href, u])).values()].slice(0, 3);
  const parts = [];
  let total = 0;
  for (const u of unique) {
    if (total > 300 * 1024) break;
    try {
      const res = await fetchLimited(u, { redirect: "follow" });
      if (!res.ok) continue;
      const text = (await res.text()).slice(0, 200 * 1024);
      total += text.length;
      parts.push(text);
    } catch {
      /* a stylesheet we cannot read is simply not counted */
    }
  }
  return parts.join("\n");
}

async function readCapped(res) {
  const declared = Number(res.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) {
    throw new CheckError("too_large", "That page is too large to check (" + Math.round(declared / 1024) + " KB).", 413);
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new CheckError("too_large", "That page is too large to check (over 2 MB).", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

async function checkUrl(rawUrl) {
  const url = await assertPublicUrl(rawUrl);

  if (!(await robotsAllows(url.origin, url.pathname || "/"))) {
    throw new CheckError("robots_disallowed", "That site's robots.txt asks bots not to fetch this page, so we did not.", 403);
  }

  let current = url;
  let response;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    response = await fetchLimited(current, {
      redirect: "manual",
      headers: { Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" },
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) break;
      current = await assertPublicUrl(new URL(location, current).toString());
      continue;
    }
    break;
  }

  if (!response.ok) {
    throw new CheckError("http_error", "The page answered with HTTP " + response.status + ".", 502);
  }
  const type = (response.headers.get("content-type") || "").toLowerCase();
  if (!type.includes("html")) {
    throw new CheckError("not_html", "That address did not return an HTML page.", 415);
  }

  const html = await readCapped(response);
  const finalUrl = current;
  const cssText = await fetchStylesheets(finalUrl, html);
  const seen = detect(html, cssText);
  const htmlBytes = Buffer.byteLength(html, "utf8");

  return {
    url: url.toString(),
    finalUrl: finalUrl.toString(),
    checkedAt: new Date().toISOString(),
    methodology: METHODOLOGY_VERSION,
    facts: {
      https: finalUrl.protocol === "https:",
      govNg: /(^|\.)gov\.ng$/i.test(finalUrl.hostname),
      htmlBytes,
      status: response.status,
    },
    nds: seen,
    notChecked: NOT_CHECKED,
    userAgent: USER_AGENT,
  };
}

module.exports = { checkUrl, CheckError, isPrivateIp, USER_AGENT };
