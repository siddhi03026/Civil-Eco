const buckets = new Map();

export function createRateLimiter({ windowMs = 60_000, max = 60, message = "Too many requests, please try again later." } = {}) {
  return (req, res, next) => {
    const key = `${req.ip || "unknown"}:${req.baseUrl || ""}:${req.path || ""}`;
    const now = Date.now();
    let entry = buckets.get(key);

    if (!entry || now > entry.resetAt) {
      entry = { count: 1, resetAt: now + windowMs };
      buckets.set(key, entry);
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      res.status(429);
      return next(new Error(message));
    }

    return next();
  };
}
