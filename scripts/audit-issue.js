// Runs one NDS check for a GitHub issue (or a manual workflow run) and
// writes the result as JSON in data/checks/, plus an index for the site.
//
// Input: ISSUE_BODY / REQUESTED_URL from the environment, or a URL argument.
// Output: data/checks/<slug>.json, data/checks/index.json, and (in Actions)
// slug/url/overall written to $GITHUB_OUTPUT.
const fs = require("node:fs");
const path = require("node:path");
const { checkUrl, CheckError } = require("../server/nds-check");

// Same rule as assets/js/check-render.js: hostname, dashed.
function slugFor(raw) {
  try {
    return new URL(raw).hostname
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  } catch (error) {
    return "invalid";
  }
}

function requestedUrl() {
  const direct = (process.env.REQUESTED_URL || process.argv[2] || "").trim();
  if (/^https?:\/\//i.test(direct)) return direct;
  const body = process.env.ISSUE_BODY || "";
  const match = body.match(/https?:\/\/[^\s)>\]]+/i);
  return match ? match[0] : null;
}

(async () => {
  const url = requestedUrl();
  if (!url) {
    console.error("No public URL found in the request.");
    process.exit(1);
  }

  const slug = slugFor(url);
  const dir = path.resolve(__dirname, "..", "data", "checks");
  fs.mkdirSync(dir, { recursive: true });
  const issue = process.env.ISSUE_NUMBER ? Number(process.env.ISSUE_NUMBER) : null;

  let record;
  try {
    record = { ...(await checkUrl(url)), slug, issue };
  } catch (error) {
    const known = error instanceof CheckError;
    record = {
      url,
      slug,
      issue,
      checkedAt: new Date().toISOString(),
      methodology: "live-nds-1",
      error: {
        code: known ? error.code : "server_error",
        message: known ? error.message : String((error && error.message) || error),
      },
    };
  }

  fs.writeFileSync(path.join(dir, slug + ".json"), JSON.stringify(record, null, 2) + "\n");

  const indexPath = path.join(dir, "index.json");
  let index = [];
  try {
    index = JSON.parse(fs.readFileSync(indexPath, "utf8"));
  } catch (error) {
    /* first run */
  }
  const entry = {
    slug,
    url: record.finalUrl || record.url,
    checkedAt: record.checkedAt,
    overall: record.error ? "error" : record.nds.overall,
  };
  index = [entry].concat(index.filter((item) => item.slug !== slug)).slice(0, 50);
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + "\n");

  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, "slug=" + slug + "\nurl=" + entry.url + "\noverall=" + entry.overall + "\n");
  }
  console.log(slug + " -> " + entry.overall + " (" + entry.url + ")");
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
