// Local dev server: serves the static site and the live NDS check at
// /api/check, mirroring what Vercel/Netlify do in production.
//
//   node server/dev-server.js          -> http://localhost:4322
//   PORT=5000 node server/dev-server.js
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { checkUrl, CheckError } = require("./nds-check");
const { createLimiter } = require("./rate-limit");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 4322);
const limiter = createLimiter({ windowMs: 60000, max: 5 });

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8",
};

function sendJson(res, status, body, extra) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
    ...(extra || {}),
  });
  res.end(JSON.stringify(body));
}

async function handleCheck(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }
  if (req.method !== "GET" && req.method !== "POST") {
    return sendJson(res, 405, { error: { code: "method_not_allowed", message: "Use GET or POST." } });
  }

  const ip = req.socket.remoteAddress || "unknown";
  const gate = limiter(ip);
  if (!gate.allowed) {
    return sendJson(res, 429, { error: { code: "rate_limited", message: "Too many checks. Try again in a minute." } }, { "Retry-After": String(gate.retryAfter) });
  }

  let body = {};
  if (req.method === "POST") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
    } catch {
      return sendJson(res, 400, { error: { code: "invalid_body", message: "Send JSON like {\"url\": \"https://agency.gov.ng\"}." } });
    }
  }
  const url = new URL(req.url, "http://localhost").searchParams.get("url") || body.url;

  try {
    sendJson(res, 200, await checkUrl(url));
  } catch (error) {
    const known = error instanceof CheckError;
    if (!known) console.error(error);
    sendJson(res, known ? error.status : 500, {
      error: {
        code: known ? error.code : "server_error",
        message: known ? error.message : "The check failed on our side. Try again.",
      },
    });
  }
}

http
  .createServer((req, res) => {
    const pathname = decodeURIComponent(req.url.split("?")[0]);
    if (pathname === "/api/check") return handleCheck(req, res);

    let file = path.normalize(path.join(root, pathname === "/" ? "index.html" : pathname));
    if (!file.startsWith(root)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }
    if (pathname !== "/" && pathname.endsWith("/")) file = path.join(file, "index.html");

    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        return res.end("Not found: " + pathname);
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(data);
    });
  })
  .listen(port, () => console.log("Masthead Check dev server: http://localhost:" + port + "  (API: /api/check)"));
