// Netlify function for the live NDS check. Mapped to /api/check by netlify.toml.
const { checkUrl, CheckError } = require("../../server/nds-check");
const { createLimiter } = require("../../server/rate-limit");

const limiter = createLimiter({ windowMs: 60000, max: 5 });

exports.handler = async function (event) {
  const headers = {
    "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
  };
  const json = (statusCode, body, extra) => ({ statusCode, headers: { ...headers, ...(extra || {}) }, body: JSON.stringify(body) });

  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers, body: "" };
  if (event.httpMethod !== "GET" && event.httpMethod !== "POST") {
    return json(405, { error: { code: "method_not_allowed", message: "Use GET or POST." } });
  }

  const ip = String((event.headers && (event.headers["x-nf-client-connection-ip"] || event.headers["x-forwarded-for"])) || "").split(",")[0].trim() || "unknown";
  const gate = limiter(ip);
  if (!gate.allowed) {
    return json(429, { error: { code: "rate_limited", message: "Too many checks. Try again in a minute." } }, { "Retry-After": String(gate.retryAfter) });
  }

  let body = {};
  try {
    body = event.body ? JSON.parse(event.body) : {};
  } catch {
    return json(400, { error: { code: "invalid_body", message: "Send JSON like {\"url\": \"https://agency.gov.ng\"}." } });
  }
  const url = (event.queryStringParameters && event.queryStringParameters.url) || body.url;

  try {
    return json(200, await checkUrl(url));
  } catch (error) {
    const known = error instanceof CheckError;
    if (!known) console.error(error);
    return json(known ? error.status : 500, {
      error: {
        code: known ? error.code : "server_error",
        message: known ? error.message : "The check failed on our side. Try again.",
      },
    });
  }
};
