// In-memory sliding-window limiter. Best effort per instance: serverless
// platforms may run several instances, so this is a courtesy limit, not a
// security control.
function createLimiter({ windowMs = 60000, max = 5 } = {}) {
  const hits = new Map();
  return function allow(key) {
    const now = Date.now();
    const keyId = key || "unknown";
    const recent = (hits.get(keyId) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(keyId, recent);
      return { allowed: false, retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) };
    }
    recent.push(now);
    hits.set(keyId, recent);
    if (hits.size > 5000) hits.clear(); // keep memory bounded
    return { allowed: true, retryAfter: 0 };
  };
}

module.exports = { createLimiter };
