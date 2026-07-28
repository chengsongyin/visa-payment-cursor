import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clientKeyFromHeaders,
  type RateLimitDecision,
} from "./check";

export function rateLimitHeaders(decision: RateLimitDecision): HeadersInit {
  return {
    "X-RateLimit-Limit": String(decision.limit),
    "X-RateLimit-Window": String(decision.windowSeconds),
    "X-RateLimit-Reason": decision.reason,
  };
}

/**
 * Apply Redis+Lua rate limit to an incoming request.
 * Returns a 429/503 Response when blocked; otherwise null (caller continues).
 */
export async function enforceRateLimit(
  request: Request,
  options?: { keyPrefix?: string; limit?: number; windowSeconds?: number },
): Promise<NextResponse | null> {
  const baseKey = clientKeyFromHeaders(request.headers);
  const key = options?.keyPrefix
    ? `${options.keyPrefix}:${baseKey}`
    : baseKey;

  const decision = await checkRateLimit({
    key,
    limit: options?.limit,
    windowSeconds: options?.windowSeconds,
  });

  if (decision.allowed) {
    return null;
  }

  if (decision.reason === "redis_unavailable") {
    return NextResponse.json(
      { message: "Rate limiter unavailable", reason: decision.reason },
      { status: 503, headers: rateLimitHeaders(decision) },
    );
  }

  return NextResponse.json(
    {
      message: "Too many requests. Please try again later.",
      reason: decision.reason,
      limit: decision.limit,
      windowSeconds: decision.windowSeconds,
    },
    { status: 429, headers: rateLimitHeaders(decision) },
  );
}
