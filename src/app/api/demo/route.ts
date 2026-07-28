import { NextResponse } from "next/server";
import {
  clientKeyFromHeaders,
  enforceRateLimit,
  getRateLimitConfig,
  rateLimitHeaders,
} from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * Demo endpoint mirroring the freeCodeCamp rate-limited API.
 * Hit repeatedly to observe HTTP 429 after RATE_LIMIT within TIME_WINDOW.
 */
export async function GET(request: Request) {
  const blocked = await enforceRateLimit(request, { keyPrefix: "demo" });
  if (blocked) return blocked;

  const config = getRateLimitConfig();
  const key = `demo:${clientKeyFromHeaders(request.headers)}`;

  return NextResponse.json(
    {
      message: "Welcome to the Rate Limited CaseForge API!",
      service: "caseforge-decision-desk",
      tip: "Send requests quickly to /api/demo until you receive HTTP 429.",
      redisConfigured: Boolean(config.redisUrl),
    },
    {
      headers: rateLimitHeaders({
        allowed: true,
        reason: "allowed",
        limit: config.limit,
        windowSeconds: config.windowSeconds,
        key,
      }),
    },
  );
}
