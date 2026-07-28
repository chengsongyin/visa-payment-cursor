import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  // Health stays available under load: higher separate budget, still Lua-atomic.
  const blocked = await enforceRateLimit(request, {
    keyPrefix: "health",
    limit: 60,
    windowSeconds: 60,
  });
  if (blocked) return blocked;

  return NextResponse.json({
    status: "healthy",
    service: "caseforge-decision-desk",
    timestamp: new Date().toISOString(),
  });
}
