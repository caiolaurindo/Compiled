import { NextResponse, type NextRequest } from "next/server";
import { graphql, VIEWER_QUERY } from "@/lib/github";
import { SESSION_COOKIE, STATE_COOKIE, sealSession, sessionCookieOptions } from "@/lib/session";
import { parsePalette } from "@/lib/brand";
import { parseYear, retrospectivePath } from "@/lib/retrospective";
import { siteUrl } from "@/lib/site";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiFailure } from "@/lib/api-error";

function fail(reason: string) {
  return NextResponse.redirect(`${siteUrl()}/?erro=${encodeURIComponent(reason)}`);
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const [expected, year, palette] = request.cookies.get(STATE_COOKIE)?.value.split(":") ?? [];
  if (!code || !state || state !== expected) return fail("login");

  try {
    enforceRateLimit("oauth", request.headers);
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${siteUrl()}/api/auth/callback`,
      }),
      cache: "no-store",
    });
    const body = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
    if (!body.access_token) return fail("login");

    const { viewer } = await graphql<{ viewer: { login: string } }>(body.access_token, VIEWER_QUERY, {});
    const path = retrospectivePath(viewer.login, { year: parseYear(year), palette: parsePalette(palette) });
    const res = NextResponse.redirect(siteUrl() + path);
    res.cookies.set(SESSION_COOKIE, await sealSession({ token: body.access_token, login: viewer.login }), sessionCookieOptions);
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch (error) {
    const failure = apiFailure(error);
    if (failure?.status === 429) return NextResponse.json({ error: failure.message }, failure);
    throw error;
  }
}
