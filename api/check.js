// Vercel serverless function: GET /api/check?url=... or POST /api/check {url}
// Node runtime. See server/nds-check.js for the check itself.
const { checkUrl, CheckError } = require("../server/nds-check");
const { createLimiter } = require("../server/rate-limit");

const limiter = createLimiter({ windowMs: 60000, max: 5 });

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    return res.status(405).json({ error: { code: "method_not_allowed", message: "Use GET or POST." } });
  }

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";
  const gate = limiter(ip);
  if (!gate.allowed) {
    res.setHeader("Retry-After", String(gate.retryAfter));
    return res.status(429).json({ error: { code: "rate_limited", message: "Too many checks. Try again in a minute." } });
  }

  const url = req.method === "POST" ? req.body && req.body.url : req.query && req.query.url;

  try {
    const result = await checkUrl(url);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(result);
  } catch (error) {
    const known = error instanceof CheckError;
    if (!known) console.error(error);
    return res.status(known ? error.status : 500).json({
      error: {
        code: known ? error.code : "server_error",
        message: known ? error.message : "The check failed on our side. Try again.",
      },
    });
  }
};
