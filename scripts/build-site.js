// Assembles the deployable static site into dist/ so hosts only publish
// the public pages and assets - never the server code or project docs.
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const out = path.join(root, "dist");
const pages = ["index.html", "scorecard.html", "fixpack.html", "dashboard.html", "methodology.html", "check.html"];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const page of pages) fs.copyFileSync(path.join(root, page), path.join(out, page));
fs.cpSync(path.join(root, "assets"), path.join(out, "assets"), { recursive: true });
for (const dataset of ["data/audits", "data/checks"]) {
  const src = path.join(root, dataset);
  if (fs.existsSync(src)) fs.cpSync(src, path.join(out, dataset), { recursive: true });
}
console.log("Built dist/ with " + pages.length + " pages and assets.");
