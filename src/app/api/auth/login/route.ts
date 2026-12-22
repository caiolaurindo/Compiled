import { NextResponse, type NextRequest } from "next/server";
import { STATE_COOKIE } from "@/lib/session";
import { parseRetrospectiveOptions } from "@/lib/retrospective";
import { siteUrl } from "@/lib/site";
import { enforceRateLimit } from "@/lib/rate-limit";
import { apiFailure } from "@/lib/api-error";

export async function GET(request: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "GITHUB_CLIENT_ID não configurado." }, { status: 500 });

  try {
    enforceRateLimit("login", request.headers);
  } catch (error) {
    const failure = apiFailure(error);
    if (failure) return NextResponse.json({ error: failure.message }, failure);
    throw error;
  }

  const state = crypto.randomUUID();
  const { year, palette } = parseRetrospectiveOptions(request.nextUrl.searchParams);
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", `${siteUrl()}/api/auth/callback`);
  url.searchParams.set("scope", "read:user");
  url.searchParams.set("state", state);
  url.searchParams.set("allow_signup", "false");

  const res = NextResponse.redirect(url);
  res.cookies.set(STATE_COOKIE, `${state}:${year}:${palette}`, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
