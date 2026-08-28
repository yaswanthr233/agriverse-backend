import { env } from '../config/env.js';
import { ApiResponse } from '../utils/ApiResponse.js';

interfaceRateLimiter: {
  // Map of client identifier -> array of request timestamps (epoch ms)
}
const requestLog = new Map();

// Periodic cleanup of stale entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  const windowMs = env.AI_RATE_LIMIT_WINDOW_MS;
  for (const [key, timestamps] of requestLog.entries()) {
    const valid = timestamps.filter((t) => now - t < windowMs);
    if (valid.length === 0) {
      requestLog.delete(key);
    } else {
      requestLog.set(key, valid);
    }
  }
}, 5 * 60 * 1000).unref();

export function aiRateLimiter(req, res, next) {
  // Allow test environments to bypass rate limiting
  if (env.NODE_ENV === 'test') {
    return next();
  }

  const clientId = req.user?.id ? `user:${req.user.id}` : `ip:${req.ip || req.socket.remoteAddress}`;
  const now = Date.now();
  const windowMs = env.AI_RATE_LIMIT_WINDOW_MS;
  const maxRequests = env.AI_RATE_LIMIT_MAX;

  const timestamps = requestLog.get(clientId) || [];
  const recentTimestamps = timestamps.filter((t) => now - t < windowMs);

  if (recentTimestamps.length >= maxRequests) {
    const oldest = recentTimestamps[0];
    const retryAfterSec = Math.ceil((windowMs - (now - oldest)) / 1000);
    res.setHeader('Retry-After', String(retryAfterSec));
    return res
      .status(429)
      .json(
        ApiResponse.error(
          `AI request rate limit exceeded (${maxRequests} requests per minute). Please try again in ${retryAfterSec} seconds.`,
          'RATE_LIMIT_EXCEEDED'
        )
      );
  }

  recentTimestamps.push(now);
  requestLog.set(clientId, recentTimestamps);
  next();
}
