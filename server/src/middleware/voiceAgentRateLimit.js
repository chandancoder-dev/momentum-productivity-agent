const MAX_SESSION_REQUESTS = 10;
const WINDOW_MS = 60 * 1000;
const buckets = new Map();
let lastCleanupAt = 0;

export function voiceAgentSessionRateLimit(req, res, next) {
  const now = Date.now();
  if (now - lastCleanupAt >= WINDOW_MS) {
    for (const [key, bucket] of buckets) {
      if (now - bucket.startedAt >= WINDOW_MS) buckets.delete(key);
    }
    lastCleanupAt = now;
  }

  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.startedAt >= WINDOW_MS) {
    bucket = { startedAt: now, count: 0 };
    buckets.set(key, bucket);
  }

  if (bucket.count >= MAX_SESSION_REQUESTS) {
    res.set('Retry-After', '60');
    res.set('X-Retry-After', '60');
    return res.status(429).json({
      error: {
        code: 'VOICE_AGENT_RATE_LIMITED',
        message: 'Too many voice session attempts. Please wait a minute and try again.',
      },
    });
  }

  bucket.count += 1;
  return next();
}
