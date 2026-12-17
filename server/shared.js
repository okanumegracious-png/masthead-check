// Constants and web-standard helpers shared by the Node adapters and the
// Cloudflare Worker. No Node-only APIs here.

const BOT_NAME = "MastheadCheckBot";
const USER_AGENT =
  "MastheadCheckBot/0.1 (+https://okanumegracious-png.github.io/masthead-check/; independent NDS adoption check)";
const TIMEOUT_MS = 8000;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const MAX_STYLESHEETS = 3;
const MAX_STYLESHEET_BYTES = 200 * 1024;
const MAX_ROBOTS_BYTES = 64 * 1024;

class CheckError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status || 400;
  }
}

async function fetchLimited(url, options, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...(options || {}),
      signal: controller.signal,
      headers: { "User-Agent": USER_AGENT, ...((options && options.headers) || {}) },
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

// Reads a response body as text, refusing anything over MAX_BYTES.
async function readCapped(response) {
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared > MAX_BYTES) {
    throw new CheckError("too_large", "That page is too large to check (" + Math.round(declared / 1024) + " KB).", 413);
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      throw new CheckError("too_large", "That page is too large to check (over 2 MB).", 413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(bytes);
}

function byteLength(text) {
  return new TextEncoder().encode(text).length;
}

module.exports = {
  BOT_NAME,
  USER_AGENT,
  TIMEOUT_MS,
  MAX_BYTES,
  MAX_REDIRECTS,
  MAX_STYLESHEETS,
  MAX_STYLESHEET_BYTES,
  MAX_ROBOTS_BYTES,
  CheckError,
  fetchLimited,
  readCapped,
  byteLength,
};
