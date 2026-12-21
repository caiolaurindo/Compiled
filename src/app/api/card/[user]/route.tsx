import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { ShareCard } from "@/components/share/ShareCard";
import { CARD_SIZE, cardFilename, cardLabels, parseCardVariant } from "@/lib/card";
import { palettes } from "@/lib/brand";
import { cardFonts } from "@/lib/card-fonts";
import { getStats, parseTimeZone } from "@/lib/data";
import { DEMO_LOGIN, parseRetrospectiveOptions } from "@/lib/retrospective";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiFailure, PRIVATE_NO_STORE } from "@/lib/api-error";
import { displayUrl } from "@/lib/site";

export async function GET(request: NextRequest, ctx: RouteContext<"/api/card/[user]">) {
  const { user } = await ctx.params;
  const params = request.nextUrl.searchParams;
  const format = params.get("format") === "landscape" ? "landscape" : "story";
  const variant = parseCardVariant(params.get("variant"));
  const { year, palette } = parseRetrospectiveOptions(params);
  const scope = params.get("scope") === "self" ? "self" : "public";

  let stats;
  try {
    await enforceRateLimit("card", request.headers);
    stats = await getStats(user, year, parseTimeZone(params.get("tz")), scope);
  } catch (e) {
    const failure = apiFailure(e);
    if (failure) return new Response(failure.message, failure);
    throw e;
  }
  if (variant !== "retrospective" && stats.commits === 0) {
    return new Response(`Este ano não tem commits para gerar o card de ${cardLabels[variant].toLowerCase()}.`, {
      status: 404,
      headers: { "Cache-Control": PRIVATE_NO_STORE },
    });
  }

  const { width, height } = CARD_SIZE[format];
  const login = user.toLowerCase() === DEMO_LOGIN ? DEMO_LOGIN : stats.login;
  const headers: Record<string, string> = {
    "Cache-Control": params.get("scope") === "public" ? "public, max-age=300, s-maxage=900" : PRIVATE_NO_STORE,
  };
  if (params.has("download")) headers["Content-Disposition"] = `attachment; filename="${cardFilename(login, year, format, variant)}"`;

  return new ImageResponse(<ShareCard stats={stats} format={format} variant={variant} url={displayUrl(`/${login}`)} palette={palettes[palette]} />, {
    width,
    height,
    fonts: await cardFonts(),
    headers,
  });
}
