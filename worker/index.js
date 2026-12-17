// Cloudflare Worker: the live NDS check API.
//   GET  /api/check?url=https://agency.gov.ng
//   POST /api/check  {"url": "https://agency.gov.ng"}
// Shares the check pipeline with the Node adapters (server/check-core.js).
import shared from "../server/shared.js";
import core from "../server/check-core.js";

// Best-effort, per isolate. Workers scale out, so this is a courtesy limit.
const hits = new Map();
function allow(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((time) => now - time < 60000);
  if (recent.length >= 5) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

function isBlockedHost(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || /\.(localhost|local|internal|home\.arpa)$/.test(host)) return true;
  const v4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }
  if (host === "::" || host === "::1") return true;
  if (host.startsWith("fe80") || host.startsWith("fc") || host.startsWith("fd")) return true;
  return false;
}

async function guardUrl(raw) {
  let url;
  try {
    url = new URL(String(raw || "").trim());
  } catch (error) {
    throw new shared.CheckError("invalid_url", "That does not look like a web address. Try https://agency.gov.ng");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new shared.CheckError("invalid_scheme", "Only http and https addresses can be checked.");
  }
  if (url.username || url.password) {
    throw new shared.CheckError("invalid_url", "Remove the username or password from the address.");
  }
  if (isBlockedHost(url.hostname)) {
    throw new shared.CheckError("blocked_host", "That address points to a private network, so it cannot be checked.");
  }
  return url;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(body, status, extra) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS, ...(extra || {}) },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/check" && url.pathname !== "/api/check/") {
      return json({ error: { code: "not_found", message: "Use /api/check?url=https://agency.gov.ng" } }, 404);
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (request.method !== "GET" && request.method !== "POST") {
      return json({ error: { code: "method_not_allowed", message: "Use GET or POST." } }, 405);
    }

    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    if (!allow(ip)) {
      return json({ error: { code: "rate_limited", message: "Too many checks. Try again in a minute." } }, 429, {
        "Retry-After": "60",
      });
    }

    let body = {};
    if (request.method === "POST") {
      try {
        body = await request.json();
      } catch (error) {
        return json({ error: { code: "invalid_body", message: 'Send JSON like {"url": "https://agency.gov.ng"}.' } }, 400);
      }
    }
    const target = url.searchParams.get("url") || body.url;

    try {
      return json(await core.runCheck(target, { guardUrl }));
    } catch (error) {
      const known = error instanceof shared.CheckError;
      return json(
        { error: { code: known ? error.code : "server_error", message: known ? error.message : "The check failed. Try again." } },
        known ? error.status : 500
      );
    }
  },
};
