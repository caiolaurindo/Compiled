import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STATE_COOKIE } from "@/lib/session";
import { graphql } from "@/lib/github";
import { currentYear } from "@/lib/retrospective";
import { GET as start } from "./login/route";
import { GET as finish } from "./callback/route";
import { POST as logout } from "./logout/route";

vi.mock("@/lib/session", () => ({
  STATE_COOKIE: "compiled_oauth_state",
  SESSION_COOKIE: "compiled_session",
  sealSession: vi.fn(async () => "test-session"),
  unsealSession: vi.fn(async (value?: string) => (value === "valid-session" ? { token: "user-token", login: "octocat" } : null)),
  sessionCookieOptions: {},
}));

vi.mock("@/lib/github", () => ({
  VIEWER_QUERY: "viewer",
  graphql: vi.fn(async () => ({ viewer: { login: "octocat" } })),
}));

const ORIGIN = "https://compiled.test";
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
  vi.restoreAllMocks();
});

describe("saída", () => {
  const logoutRequest = (headers: Record<string, string>) =>
    new NextRequest(`${ORIGIN}/api/auth/logout`, { method: "POST", headers: { cookie: "compiled_session=valid-session", ...headers } });

  it("revoga o token no GitHub e apaga a sessão", async () => {
    vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret");
    const revoke = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", revoke);
    const response = await logout(logoutRequest({ origin: ORIGIN }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
    expect(response.cookies.get("compiled_session")?.value).toBe("");
    const [url, init] = revoke.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/applications/test-client/token");
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(String(init.body))).toEqual({ access_token: "user-token" });
  });

  it("sai mesmo se o GitHub não responder", async () => {
    vi.stubEnv("GITHUB_CLIENT_SECRET", "test-secret");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("timeout"); }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await logout(logoutRequest({ origin: ORIGIN }));
    expect(response.cookies.get("compiled_session")?.value).toBe("");
  });

  it("recusa a saída pedida por outro site", async () => {
    const revoke = vi.fn();
    vi.stubGlobal("fetch", revoke);
    const response = await logout(logoutRequest({ origin: "https://atacante.test" }));
    expect(response.status).toBe(403);
    expect(revoke).not.toHaveBeenCalled();
  });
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

  it("volta para o início com aviso se o GitHub falhar depois de entregar o token", async () => {
    vi.mocked(graphql).mockRejectedValueOnce(new Error("GitHub fora do ar"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { state, cookie } = await startLogin("year=2025&theme=blue");
    const response = await finishLogin(state, cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/?erro=login`);
    expect(response.cookies.get("compiled_session")).toBeUndefined();
  });

  it("volta para o início com aviso se a troca do código não responder", async () => {
    exchange.mockRejectedValueOnce(new Error("timeout"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { state, cookie } = await startLogin("year=2025&theme=blue");
    const response = await finishLogin(state, cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/?erro=login`);
  });

  it("recusa o retorno com state diferente antes da troca do código", async () => {
    const { cookie } = await startLogin("year=2025&theme=blue");
    const response = await finishLogin("outro-state", cookie);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/?erro=login`);
    expect(exchange).not.toHaveBeenCalled();
  });
});
