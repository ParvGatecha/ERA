import { ApiError } from "@/lib/security/errors";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export interface RateLimitConfig {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  remaining: number;
  resetAt: number;
  headers: Record<string, string>;
}

/**
 * Sliding-window in-memory rate limiter for API routes.
 * Enforces per-user and per-IP quotas with standard rate-limit headers.
 */
export function enforceRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      remaining: Math.max(0, limit - 1),
      resetAt,
      headers: {
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": String(Math.max(0, limit - 1)),
        "X-RateLimit-Reset": String(Math.ceil(resetAt / 1000)),
      },
    };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    throw new ApiError(
      429,
      "RATE_LIMIT_EXCEEDED",
      `Too many requests. Please retry in ${retryAfterSec}s.`,
      { retryAfterSeconds: retryAfterSec }
    );
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);

  return {
    remaining,
    resetAt: existing.resetAt,
    headers: {
      "X-RateLimit-Limit": String(limit),
      "X-RateLimit-Remaining": String(remaining),
      "X-RateLimit-Reset": String(Math.ceil(existing.resetAt / 1000)),
    },
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "unknown";
}
