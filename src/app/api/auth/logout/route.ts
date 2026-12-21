import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, unsealSession } from "@/lib/session";
import { siteUrl } from "@/lib/site";

/** Revoga o token no GitHub, para um cookie copiado não continuar valendo. Falhas não impedem a saída. */
async function revokeToken(token: string) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  if (!clientId || !clientSecret) return;
  try {
    await fetch(`https://api.github.com/applications/${encodeURIComponent(clientId)}/token`, {
      method: "DELETE",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/json",
        "User-Agent": "compiled-app",
      },
      body: JSON.stringify({ access_token: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });
  } catch (error) {
    console.error("Não deu para revogar o token no GitHub:", error);
  }
}

export async function POST(request: NextRequest) {
  // Só aceita a saída pedida pelo próprio site.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(siteUrl()).origin) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }

  const session = await unsealSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) await revokeToken(session.token);

  const res = NextResponse.redirect(`${siteUrl()}/`, 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
