// Node entry point for the NDS check: the shared pipeline plus a DNS-based
// guard against private/loopback hosts.
const dns = require("node:dns").promises;
const net = require("node:net");
const shared = require("./shared");
const { runCheck } = require("./check-core");

const TIMEOUT_MS = Number(process.env.CHECK_TIMEOUT_MS || shared.TIMEOUT_MS);

function isPrivateIp(address) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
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
    throw new shared.CheckError("invalid_url", "That does not look like a web address. Try https://agency.gov.ng");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new shared.CheckError("invalid_scheme", "Only http and https addresses can be checked.");
  }
  if (url.username || url.password) {
    throw new shared.CheckError("invalid_url", "Remove the username or password from the address.");
  }
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || /\.(localhost|local|internal|home\.arpa)$/.test(host)) {
    throw new shared.CheckError("blocked_host", "That address points to a private network, so it cannot be checked.");
  }
  let addresses;
  try {
    addresses = await dns.lookup(host, { all: true });
  } catch {
    throw new shared.CheckError("dns_failed", "That domain could not be found.");
  }
  if (!addresses.length || addresses.some((entry) => isPrivateIp(entry.address))) {
    throw new shared.CheckError("blocked_host", "That address points to a private network, so it cannot be checked.");
  }
  return url;
}

async function checkUrl(rawUrl) {
  return runCheck(rawUrl, { guardUrl: assertPublicUrl, timeoutMs: TIMEOUT_MS });
}

module.exports = { checkUrl, CheckError: shared.CheckError, isPrivateIp, USER_AGENT: shared.USER_AGENT };
