import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientIp, enforceRateLimit, RateLimitError } from "./rate-limit";

vi.mock("server-only", () => ({}));

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const repeat = async (times: number, run: () => Promise<void>) => {
  for (let i = 0; i < times; i++) await run();
};

describe("limites em memória", () => {
  it("limita a geração por cliente e permite tentar novamente após a janela", async () => {
    vi.stubEnv("VERCEL", "1");
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.1" });
    await repeat(24, () => enforceRateLimit("card", headers));
    await expect(enforceRateLimit("card", headers)).rejects.toBeInstanceOf(RateLimitError);
    await expect(enforceRateLimit("card", new Headers({ "x-vercel-forwarded-for": "192.0.2.2" }))).resolves.toBeUndefined();
    vi.advanceTimersByTime(60_000);
    await expect(enforceRateLimit("card", headers)).resolves.toBeUndefined();
  });

  it("um único IP não esgota as coletas de todo mundo", async () => {
    vi.stubEnv("VERCEL", "1");
    const attacker = new Headers({ "x-vercel-forwarded-for": "198.51.100.7" });
    await repeat(12, () => enforceRateLimit("collection", attacker));
    await expect(enforceRateLimit("collection", attacker)).rejects.toBeInstanceOf(RateLimitError);
    await expect(enforceRateLimit("collection", new Headers({ "x-vercel-forwarded-for": "198.51.100.8" }))).resolves.toBeUndefined();
    vi.advanceTimersByTime(10 * 60_000);
  });
});

describe("clientIp", () => {
  it("na Vercel, lê só o cabeçalho da plataforma", () => {
    vi.stubEnv("VERCEL", "1");
    expect(clientIp(new Headers({ "x-vercel-forwarded-for": "203.0.113.5", "x-forwarded-for": "10.0.0.1" }))).toBe("203.0.113.5");
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5" }))).toBeNull();
  });

  it("fora da Vercel, usa CLIENT_IP_HEADER e ignora valores que não são IP", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("CLIENT_IP_HEADER", "CF-Connecting-IP");
    expect(clientIp(new Headers({ "cf-connecting-ip": "2001:db8::1" }))).toBe("2001:db8::1");
    expect(clientIp(new Headers({ "cf-connecting-ip": "não-é-ip" }))).toBeNull();
  });

  it("sem configuração, não confia em cabeçalho nenhum", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("CLIENT_IP_HEADER", "");
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.5" }))).toBeNull();
  });
});

describe("limite compartilhado", () => {
  it("conta no armazenamento compartilhado e devolve o tempo restante", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "fixture");
    const counts = new Map<string, number>();
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      const [[, key]] = JSON.parse(String(init.body)) as [string, string][];
      const count = (counts.get(key) ?? 0) + 1;
      counts.set(key, count);
      return Response.json([{ result: count }, { result: 1 }, { result: 42_000 }]);
    });
    vi.stubGlobal("fetch", fetchMock);
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.50" });
    await repeat(60, () => enforceRateLimit("stats", headers));
    const error = await enforceRateLimit("stats", headers).catch(e => e);
    expect(error).toBeInstanceOf(RateLimitError);
    expect(error.retryAfter).toBe(42);
    expect(fetchMock.mock.calls[0][0]).toBe("https://redis.test/pipeline");
  });

  it("se o armazenamento falhar, volta para o limite em memória", async () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "fixture");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("erro", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(enforceRateLimit("stats")).resolves.toBeUndefined();
  });
});
