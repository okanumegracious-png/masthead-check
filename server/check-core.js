// The check pipeline, written with web-standard APIs only so the Node
// adapters and the Cloudflare Worker share one implementation.
//
// The caller supplies guardUrl() - the environment-specific safety check
// (DNS resolution on Node, hostname rules on Workers).
const shared = require("./shared");
const { detect } = require("./detect");
const { robotsAllowsText } = require("./robots");
const { NOT_CHECKED } = require("./patterns");

// Same-origin stylesheets up to 3 files / 200 KB each. Tokens and @font-face
// usually live there, and third-party CSS is left alone on purpose.
async function fetchStylesheets(baseUrl, html, timeoutMs) {
  const links = [];
  const tagRe = /<link\b[^>]*>/gi;
  let match;
  while ((match = tagRe.exec(html))) {
    const tag = match[0];
    if (!/rel\s*=\s*["']?stylesheet/i.test(tag)) continue;
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (!href) continue;
    try {
      const url = new URL(href[1], baseUrl);
      if (url.origin === baseUrl.origin && (url.protocol === "http:" || url.protocol === "https:")) links.push(url);
    } catch (error) {
      /* ignore a broken href */
    }
  }
  const unique = [...new Map(links.map((url) => [url.href, url])).values()].slice(0, shared.MAX_STYLESHEETS);
  const parts = [];
  let total = 0;
  for (const url of unique) {
    if (total > 300 * 1024) break;
    try {
      const response = await shared.fetchLimited(url, { redirect: "follow" }, timeoutMs);
      if (!response.ok) continue;
      const text = (await response.text()).slice(0, shared.MAX_STYLESHEET_BYTES);
      total += text.length;
      parts.push(text);
    } catch (error) {
      /* a stylesheet we cannot read is simply not counted */
    }
  }
  return parts.join("\n");
}

async function runCheck(rawUrl, options) {
  const opts = options || {};
  const guardUrl = opts.guardUrl || (async (value) => new URL(String(value || "").trim()));
  const timeoutMs = opts.timeoutMs || shared.TIMEOUT_MS;

  let url = await guardUrl(rawUrl);

  // robots.txt: named group for our bot wins over "*".
  let allowed = true;
  try {
    const robots = await shared.fetchLimited(url.origin + "/robots.txt", { redirect: "follow" }, timeoutMs);
    if (robots.ok) {
      allowed = robotsAllowsText((await robots.text()).slice(0, shared.MAX_ROBOTS_BYTES), url.pathname || "/", shared.BOT_NAME);
    }
  } catch (error) {
    /* no reachable robots.txt means no restrictions we can read */
  }
  if (!allowed) {
    throw new shared.CheckError("robots_disallowed", "That site's robots.txt asks bots not to fetch this page, so we did not.", 403);
  }

  let current = url;
  let response;
  for (let hop = 0; hop <= shared.MAX_REDIRECTS; hop++) {
    response = await shared.fetchLimited(
      current,
      { redirect: "manual", headers: { Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" } },
      timeoutMs
    );
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) break;
      current = await guardUrl(new URL(location, current).toString());
      continue;
    }
    break;
  }

  if (!response.ok) {
    throw new shared.CheckError("http_error", "The page answered with HTTP " + response.status + ".", 502);
  }
  const type = (response.headers.get("content-type") || "").toLowerCase();
  if (!type.includes("html")) {
    throw new shared.CheckError("not_html", "That address did not return an HTML page.", 415);
  }

  const html = await shared.readCapped(response);
  const cssText = await fetchStylesheets(current, html, timeoutMs);
  const seen = detect(html, cssText);

  return {
    url: url.toString(),
    finalUrl: current.toString(),
    checkedAt: new Date().toISOString(),
    methodology: "live-nds-1",
    facts: {
      https: current.protocol === "https:",
      govNg: /(^|\.)gov\.ng$/i.test(current.hostname),
      htmlBytes: shared.byteLength(html),
      status: response.status,
    },
    nds: seen,
    notChecked: NOT_CHECKED,
    userAgent: shared.USER_AGENT,
  };
}

module.exports = { runCheck };
