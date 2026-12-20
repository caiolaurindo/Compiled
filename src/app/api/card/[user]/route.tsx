import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { ShareCard, CARD_SIZE, type CardFormat } from "@/components/share/ShareCard";
import { cardFonts } from "@/lib/card-fonts";
import { getStats, NoTokenError, parseTimeZone } from "@/lib/data";
import { parseYear } from "@/lib/retrospective";
import { GitHubError } from "@/lib/github";
import { displayUrl } from "@/lib/site";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/card/[user]">) {
  const { user } = await ctx.params;
  const params = request.nextUrl.searchParams;
  const format: CardFormat = params.get("format") === "landscape" ? "landscape" : "story";
  const year = parseYear(params.get("year"));

  let stats;
  try {
    stats = await getStats(user, year, parseTimeZone(params.get("tz")));
  } catch (e) {
    if (e instanceof GitHubError) return new Response(e.message, { status: e.kind === "not_found" ? 404 : e.status });
    if (e instanceof NoTokenError) return new Response(e.message, { status: 503 });
    throw e;
  }

  const { width, height } = CARD_SIZE[format];
  const headers: Record<string, string> = { "Cache-Control": "public, max-age=3600, s-maxage=3600" };
  if (params.has("download")) headers["Content-Disposition"] = `attachment; filename="compiled-${stats.login}-${year}-${format}.png"`;

  return new ImageResponse(<ShareCard stats={stats} format={format} url={displayUrl(`/${stats.login}`)} />, {
    width,
    height,
    fonts: await cardFonts(),
    headers,
  });
}
