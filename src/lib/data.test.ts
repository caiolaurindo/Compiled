import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { headers } from "next/headers";
import { collectActivity, collectContributionCalendar, GitHubError } from "@/lib/github";
import { getSession } from "./session";
import { sampleActivity } from "./stats";
import { getStats } from "./data";
import { RateLimitError } from "./rate-limit";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("./session", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/github", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/github")>();
  return {
    GitHubError: actual.GitHubError,
    hoursIn: actual.hoursIn,
    collectActivity: vi.fn(),
    collectContributionCalendar: vi.fn(),
  };
});

/** Atividade coletada de exemplo: os horários vêm como instantes, não como histograma. */
function collected(overrides: Partial<ReturnType<typeof sampleActivity>> = {}) {
  const { hours: _hours, ...activity } = { ...sampleActivity(), ...overrides };
  return { ...activity, commitTimes: [Date.UTC(2026, 0, 5, 23, 30)] };
}

let login = 0;
/** Cada teste usa um login novo, porque o cache da camada de dados vive no módulo. */
const nextLogin = () => `conta-${++login}`;

beforeEach(() => {
  vi.mocked(headers).mockRejectedValue(new Error("fora de uma requisição"));
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("calendário de contribuições autenticado", () => {
  it("mantém o calendário público quando a sessão mostra um total menor", async () => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    const user = nextLogin();
    vi.mocked(getSession).mockResolvedValue({ login: user, token: "session-fixture" });
    const publicCalendar = { total: 933, restricted: 199, days: [{ date: "2026-01-01", count: 4 }] };
    vi.mocked(collectContributionCalendar).mockResolvedValue(publicCalendar);
    vi.mocked(collectActivity).mockResolvedValue(collected({ totalCommits: 615, contributions: { total: 900, restricted: 0, days: [] } }));
    const stats = await getStats(user, 2026);
    expect(collectContributionCalendar).toHaveBeenCalledWith("public-fixture", user, 2026);
    expect(stats.commits).toBe(615);
    expect(stats.contributions?.total).toBe(933);
    expect(stats.contributions?.calendar[0].count).toBe(4);
  });

  it("mantém o calendário da sessão quando o total é maior", async () => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    const user = nextLogin();
    vi.mocked(getSession).mockResolvedValue({ login: user, token: "session-fixture" });
    vi.mocked(collectActivity).mockResolvedValue(collected({ contributions: { total: 1007, restricted: 0, days: [] } }));
    vi.mocked(collectContributionCalendar).mockResolvedValue({ total: 933, restricted: 199, days: [] });
    expect((await getStats(user, 2026)).contributions?.total).toBe(1007);
  });
});

describe("cache das coletas", () => {
  beforeEach(() => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    vi.mocked(getSession).mockResolvedValue(null);
  });

  it("trocar o fuso não faz outra coleta, só recalcula o horário", async () => {
    const user = nextLogin();
    vi.mocked(collectActivity).mockResolvedValue(collected());
    const utc = await getStats(user, 2026, "UTC");
    const saoPaulo = await getStats(user, 2026, "America/Sao_Paulo");
    expect(collectActivity).toHaveBeenCalledTimes(1);
    expect(utc.peakHour).toBe(23);
    expect(saoPaulo.peakHour).toBe(20);
  });

  it("guarda o 'não encontrado' e não consulta o GitHub de novo", async () => {
    const user = nextLogin();
    vi.mocked(collectActivity).mockRejectedValue(new GitHubError("Usuário não encontrado.", 404, "not_found"));
    await expect(getStats(user, 2026)).rejects.toMatchObject({ kind: "not_found" });
    await expect(getStats(user, 2026)).rejects.toMatchObject({ kind: "not_found" });
    expect(collectActivity).toHaveBeenCalledTimes(1);
  });

  it("não guarda outros erros: a próxima visita tenta de novo", async () => {
    const user = nextLogin();
    vi.mocked(collectActivity).mockRejectedValueOnce(new GitHubError("A API respondeu 502.", 502)).mockResolvedValue(collected());
    await expect(getStats(user, 2026)).rejects.toMatchObject({ status: 502 });
    await expect(getStats(user, 2026)).resolves.toBeTruthy();
    expect(collectActivity).toHaveBeenCalledTimes(2);
  });

  it("aplica o limite por cliente também nas páginas", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.mocked(headers).mockResolvedValue(new Headers({ "x-vercel-forwarded-for": "198.51.100.99" }) as never);
    vi.mocked(collectActivity).mockResolvedValue(collected());
    for (let i = 0; i < 12; i++) await getStats(nextLogin(), 2026);
    await expect(getStats(nextLogin(), 2026)).rejects.toBeInstanceOf(RateLimitError);
  });
});
