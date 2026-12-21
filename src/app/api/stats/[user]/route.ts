import { NextResponse, type NextRequest } from "next/server";
import { getStats, parseTimeZone } from "@/lib/data";
import { parseYear } from "@/lib/retrospective";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiFailure, PRIVATE_NO_STORE } from "@/lib/api-error";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/stats/[user]">) {
  const { user } = await ctx.params;
  const year = parseYear(request.nextUrl.searchParams.get("year"));
  const tz = parseTimeZone(request.nextUrl.searchParams.get("tz"));
  try {
    await enforceRateLimit("stats", request.headers);
    const stats = await getStats(user, year, tz);
    return NextResponse.json(stats, { headers: { "Cache-Control": PRIVATE_NO_STORE } });
  } catch (e) {
    const failure = apiFailure(e);
    if (failure) return NextResponse.json({ error: failure.message }, failure);
    throw e;
  }
}
