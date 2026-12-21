import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STATE_COOKIE } from "@/lib/session";
import { currentYear } from "@/lib/retrospective";
import { GET as start } from "./login/route";
import { GET as finish } from "./callback/route";

vi.mock("@/lib/session", () => ({
  STATE_COOKIE: "recompiled_oauth_state",
  SESSION_COOKIE: "recompiled_session",
  sealSession: vi.fn(async () => "test-session"),
  sessionCookieOptions: {},
}));

vi.mock("@/lib/github", () => ({
  VIEWER_QUERY: "viewer",
  graphql: vi.fn(async () => ({ viewer: { login: "octocat" } })),
}));

const ORIGIN = "https://recompiled.test";
const exchange = vi.fn(async () => Response.json({ access_token: "test-token" }));

async function startLogin(query: string) {
  const response = await start(new NextRequest(`${ORIGIN}/api/auth/login?${query}`));
  const authorization = new URL(response.headers.get("location")!);
  return {
    state: authorization.searchParams.get("state")!,
    cookie: response.cookies.get(STATE_COOKIE)!.value,
  };
}

function finishLogin(state: string, cookie: string) {
  const request = new NextRequest(`${ORIGIN}/api/auth/callback?code=test&state=${state}`, {
    headers: { cookie: `${STATE_COOKIE}=${cookie}` },
  });
  return finish(request);
}

beforeEach(() => {
  exchange.mockClear();
  vi.stubGlobal("fetch", exchange);
  vi.stubEnv("GITHUB_CLIENT_ID", "test-client");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", ORIGIN);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("retorno do GitHub", () => {
  it("abre a retrospectiva do usuário com ano e cor escolhidos", async () => {
    const { state, cookie } = await startLogin("year=2025&theme=blue");
    const response = await finishLogin(state, cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/octocat?year=2025&theme=blue`);
    expect(response.cookies.get(STATE_COOKIE)?.value).toBe("");
  });

  it("usa o ano atual e verde para valores inválidos", async () => {
    const { state, cookie } = await startLogin("year=2007&theme=constructor");
    const response = await finishLogin(state, cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/octocat?year=${currentYear()}&theme=green`);
  });

  it("recusa o retorno com state diferente antes da troca do código", async () => {
    const { cookie } = await startLogin("year=2025&theme=blue");
    const response = await finishLogin("outro-state", cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/?erro=login`);
    expect(exchange).not.toHaveBeenCalled();
  });
});
