// Pure robots.txt matching. The caller fetches the file; this decides.

// Supports * wildcards and a trailing $ anchor, as the robots.txt spec does.
function robotsPathMatches(pattern, path) {
  if (!pattern) return false;
  const anchored = pattern.endsWith("$");
  const core = anchored ? pattern.slice(0, -1) : pattern;
  const regex = new RegExp(
    "^" + core.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + (anchored ? "$" : "")
  );
  return regex.test(path);
}

// A group that names our bot wins over "*"; the longest matching rule wins;
// Allow beats Disallow on a tie.
function robotsAllowsText(text, path, botName) {
  const groups = [];
  let current = null;
  for (const rawLine of String(text || "").split(/\r?\n/)) {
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

  const bot = String(botName || "").toLowerCase();
  const named = groups.filter((group) =>
    group.agents.some((agent) => agent !== "*" && agent.split("/")[0].trim() && bot.startsWith(agent.split("/")[0].trim()))
  );
  const use = named.length ? named : groups.filter((group) => group.agents.includes("*"));
  if (!use.length) return true;

  let winner = null;
  for (const rule of use.flatMap((group) => group.rules)) {
    if (!robotsPathMatches(rule.path, path)) continue;
    if (!winner || rule.path.length > winner.path.length || (rule.path.length === winner.path.length && rule.allow)) {
      winner = rule;
    }
  }
  return winner ? winner.allow : true;
}

module.exports = { robotsPathMatches, robotsAllowsText };
