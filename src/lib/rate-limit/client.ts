import { createClient, type RedisClientType } from "redis";

let client: RedisClientType | null = null;
let connecting: Promise<RedisClientType> | null = null;

export type RateLimitConfig = {
  redisUrl: string | undefined;
  limit: number;
  windowSeconds: number;
  /** When Redis is down/unavailable: allow traffic (true) or 503 (false). */
  failOpen: boolean;
};

export function getRateLimitConfig(): RateLimitConfig {
  return {
    redisUrl: process.env.REDIS_URL?.trim() || undefined,
    limit: Math.max(1, Number(process.env.RATE_LIMIT ?? 5) || 5),
    windowSeconds: Math.max(1, Number(process.env.TIME_WINDOW ?? 60) || 60),
    failOpen: (process.env.RATE_LIMIT_FAIL_OPEN ?? "true").toLowerCase() !== "false",
  };
}

/**
 * Lazily connect a singleton Redis client (Node runtime only).
 * Failure isolation: callers must handle connection errors.
 */
export async function getRedisClient(
  redisUrl = getRateLimitConfig().redisUrl,
): Promise<RedisClientType | null> {
  if (!redisUrl) {
    return null;
  }
  if (client?.isOpen) {
    return client;
  }
  if (connecting) {
    return connecting;
  }

  connecting = (async () => {
    const next = createClient({ url: redisUrl });
    next.on("error", (err) => {
      console.error("[rate-limit] redis error", err);
    });
    await next.connect();
    client = next as RedisClientType;
    return client;
  })();

  try {
    return await connecting;
  } catch (err) {
    connecting = null;
    client = null;
    throw err;
  } finally {
    connecting = null;
  }
}

/** Test helper — reset singleton between unit tests. */
export async function __resetRedisClientForTests(): Promise<void> {
  if (client?.isOpen) {
    await client.quit().catch(() => undefined);
  }
  client = null;
  connecting = null;
}
