import { NextResponse, type NextRequest } from "next/server";
import { GitHubError } from "@/lib/github";
import { getStats, NoTokenError, parseTimeZone } from "@/lib/data";
import { parseYear } from "@/lib/retrospective";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/stats/[user]">) {
  const { user } = await ctx.params;
  const year = parseYear(request.nextUrl.searchParams.get("year"));
  const tz = parseTimeZone(request.nextUrl.searchParams.get("tz"));
  try {
    const stats = await getStats(user, year, tz);
    return NextResponse.json(stats, { headers: { "Cache-Control": "private, max-age=300" } });
  } catch (e) {
    if (e instanceof GitHubError) return NextResponse.json({ error: e.message }, { status: e.kind === "not_found" ? 404 : e.status });
    if (e instanceof NoTokenError) return NextResponse.json({ error: e.message }, { status: 503 });
    throw e;
  }
}
