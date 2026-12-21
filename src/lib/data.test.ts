import { afterEach, describe, expect, it, vi } from "vitest";
import { collectActivity, collectContributionCalendar } from "@/lib/github";
import { getSession } from "./session";
import { sampleActivity } from "./stats";
import { getStats } from "./data";

vi.mock("server-only", () => ({}));
vi.mock("./session", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/github", () => ({
  collectActivity: vi.fn(),
  collectContributionCalendar: vi.fn(),
}));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("calendário de contribuições autenticado", () => {
  it("mantém o calendário público quando a sessão mostra um total menor", async () => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    vi.mocked(getSession).mockResolvedValue({ login: "conta-teste", token: "session-fixture" });
    const publicCalendar = { total: 933, restricted: 199, days: [{ date: "2026-01-01", count: 4 }] };
    vi.mocked(collectContributionCalendar).mockResolvedValue(publicCalendar);
    vi.mocked(collectActivity).mockResolvedValue({
      ...sampleActivity(), totalCommits: 615, contributions: { total: 900, restricted: 0, days: [] },
    });
    const stats = await getStats("conta-teste", 2026);
    expect(collectContributionCalendar).toHaveBeenCalledWith("public-fixture", "conta-teste", 2026);
    expect(stats.commits).toBe(615);
    expect(stats.contributions?.total).toBe(933);
    expect(stats.contributions?.calendar[0].count).toBe(4);
  });

  it("mantém o calendário da sessão quando o total é maior", async () => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    vi.mocked(getSession).mockResolvedValue({ login: "outra-conta", token: "session-fixture" });
    vi.mocked(collectActivity).mockResolvedValue({
      ...sampleActivity(), contributions: { total: 1007, restricted: 0, days: [] },
    });
    vi.mocked(collectContributionCalendar).mockResolvedValue({ total: 933, restricted: 199, days: [] });
    expect((await getStats("outra-conta", 2026)).contributions?.total).toBe(1007);
  });
});
