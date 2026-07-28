import { getRateLimitConfig, getRedisClient } from "./client";
import { RATE_LIMIT_LUA } from "./script";

export type RateLimitDecision = {
  allowed: boolean;
  /** Why the decision was made — useful for Malicious QA assertions. */
  reason: "allowed" | "blocked" | "redis_unavailable" | "disabled";
  limit: number;
  windowSeconds: number;
  key: string;
};

export type CheckRateLimitInput = {
  /** Stable identity: IP, user id, or Idempotency-Key namespace. */
  key: string;
  limit?: number;
  windowSeconds?: number;
  /** Injected Redis EVAL for tests (Malicious QA). */
  evalScript?: (
    script: string,
    keys: string[],
    args: (string | number)[],
  ) => Promise<unknown>;
};

/**
 * Atomic fixed-window rate limit via Redis Lua (no race between GET and INCR).
 */
export async function checkRateLimit(
  input: CheckRateLimitInput,
): Promise<RateLimitDecision> {
  const config = getRateLimitConfig();
  const limit = input.limit ?? config.limit;
  const windowSeconds = input.windowSeconds ?? config.windowSeconds;
  const key = input.key;

  if (!key || key.trim() === "") {
    return {
      allowed: false,
      reason: "blocked",
      limit,
      windowSeconds,
      key: key ?? "",
    };
  }

  try {
    let result: unknown;

    if (input.evalScript) {
      result = await input.evalScript(RATE_LIMIT_LUA, [key], [
        limit,
        windowSeconds,
      ]);
    } else {
      const redis = await getRedisClient(config.redisUrl);
      if (!redis) {
        return {
          allowed: config.failOpen,
          reason: "disabled",
          limit,
          windowSeconds,
          key,
        };
      }
      result = await redis.eval(RATE_LIMIT_LUA, {
        keys: [key],
        arguments: [String(limit), String(windowSeconds)],
      });
    }

    const allowed = Number(result) === 1;
    return {
      allowed,
      reason: allowed ? "allowed" : "blocked",
      limit,
      windowSeconds,
      key,
    };
  } catch (err) {
    console.error("[rate-limit] check failed", err);
    return {
      allowed: config.failOpen,
      reason: "redis_unavailable",
      limit,
      windowSeconds,
      key,
    };
  }
}

export function clientKeyFromHeaders(
  headers: Headers,
  fallback = "anonymous",
): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return `rl:ip:${first}`;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return `rl:ip:${realIp}`;
  return `rl:ip:${fallback}`;
}
