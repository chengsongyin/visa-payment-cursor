import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkRateLimit, RATE_LIMIT_LUA } from "@/lib/rate-limit";
import {
  __resetRedisClientForTests,
  getRateLimitConfig,
} from "@/lib/rate-limit/client";

/**
 * Malicious QA suite for Redis+Lua rate limiting.
 * Uses an in-memory EVAL mock — no live Redis required in CI.
 */

type StoreEntry = { count: number; expiresAt: number };

function createMemoryEval() {
  const store = new Map<string, StoreEntry>();
  const now = () => Date.now();

  const evalScript = async (
    _script: string,
    keys: string[],
    args: (string | number)[],
  ) => {
    const key = keys[0] ?? "";
    const limit = Number(args[0]);
    const windowSeconds = Number(args[1]);
    const entry = store.get(key);

    if (entry && entry.expiresAt <= now()) {
      store.delete(key);
    }

    const current = store.get(key);
    if (current && current.count >= limit) {
      return 0;
    }
    if (current) {
      current.count += 1;
      return 1;
    }
    store.set(key, {
      count: 1,
      expiresAt: now() + windowSeconds * 1000,
    });
    return 1;
  };

  return { store, evalScript };
}

describe("checkRateLimit (Malicious QA)", () => {
  const prev = { ...process.env };

  beforeEach(() => {
    process.env.REDIS_URL = "redis://test";
    process.env.RATE_LIMIT = "5";
    process.env.TIME_WINDOW = "60";
    process.env.RATE_LIMIT_FAIL_OPEN = "true";
  });

  afterEach(async () => {
    process.env = { ...prev };
    await __resetRedisClientForTests();
    vi.useRealTimers();
  });

  it("allows requests under the limit (happy path)", async () => {
    const { evalScript } = createMemoryEval();
    const d = await checkRateLimit({
      key: "rl:ip:1.1.1.1",
      evalScript,
    });
    expect(d.allowed).toBe(true);
    expect(d.reason).toBe("allowed");
  });

  it("blocks on the 6th request when limit is 5", async () => {
    const { evalScript } = createMemoryEval();
    for (let i = 0; i < 5; i++) {
      await checkRateLimit({ key: "rl:ip:overflow", limit: 5, evalScript });
    }
    const blocked = await checkRateLimit({
      key: "rl:ip:overflow",
      limit: 5,
      evalScript,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("blocked");
  });

  it("treats missing/empty key as blocked (malformed identity)", async () => {
    const { evalScript } = createMemoryEval();
    const d = await checkRateLimit({ key: "", evalScript });
    expect(d.allowed).toBe(false);
  });

  it("rejects nullish key material without throwing", async () => {
    const { evalScript } = createMemoryEval();
    const d = await checkRateLimit({
      key: "   ",
      evalScript,
    });
    expect(d.allowed).toBe(false);
  });

  it("simulates Redis timeout / EVAL failure and fail-open", async () => {
    process.env.RATE_LIMIT_FAIL_OPEN = "true";
    const d = await checkRateLimit({
      key: "rl:ip:timeout",
      evalScript: async () => {
        throw new Error("simulated network timeout during redis write path");
      },
    });
    expect(d.reason).toBe("redis_unavailable");
    expect(d.allowed).toBe(true);
  });

  it("simulates Redis failure and fail-closed (503 path)", async () => {
    process.env.RATE_LIMIT_FAIL_OPEN = "false";
    const d = await checkRateLimit({
      key: "rl:ip:timeout-closed",
      evalScript: async () => {
        throw new Error("ECONNREFUSED");
      },
    });
    expect(d.reason).toBe("redis_unavailable");
    expect(d.allowed).toBe(false);
  });

  it("blocks after rapid duplicate payloads exhaust the window budget", async () => {
    const { evalScript } = createMemoryEval();
    const key = "rl:idem:dup";
    await checkRateLimit({ key, limit: 2, evalScript });
    await checkRateLimit({ key, limit: 2, evalScript });
    // Identical payload / same key within 5ms — third hits the ceiling
    vi.useFakeTimers();
    vi.setSystemTime(Date.now());
    const third = await checkRateLimit({ key, limit: 2, evalScript });
    vi.advanceTimersByTime(5);
    expect(third.allowed).toBe(false);
  });

  it("isolates buckets per key (no cross-tenant bleed)", async () => {
    const { evalScript } = createMemoryEval();
    for (let i = 0; i < 5; i++) {
      await checkRateLimit({ key: "rl:ip:a", limit: 5, evalScript });
    }
    const other = await checkRateLimit({
      key: "rl:ip:b",
      limit: 5,
      evalScript,
    });
    expect(other.allowed).toBe(true);
  });

  it("exports a non-empty Lua script with KEYS/ARGV contract", () => {
    expect(RATE_LIMIT_LUA).toContain("KEYS[1]");
    expect(RATE_LIMIT_LUA).toContain("ARGV[1]");
    expect(RATE_LIMIT_LUA).toContain('redis.call("incr"');
  });

  it("reads limit/window from env with sane floors", () => {
    process.env.RATE_LIMIT = "0";
    process.env.TIME_WINDOW = "-10";
    const cfg = getRateLimitConfig();
    expect(cfg.limit).toBeGreaterThanOrEqual(1);
    expect(cfg.windowSeconds).toBeGreaterThanOrEqual(1);
  });
});
