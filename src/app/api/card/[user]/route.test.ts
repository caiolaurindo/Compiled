import { NextRequest } from "next/server";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { collectActivity } from "@/lib/github";
import { getSession } from "@/lib/session";
import { sampleActivity } from "@/lib/stats";
import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/card-fonts", () => ({ cardFonts: vi.fn(async () => []) }));
vi.mock("@/lib/github", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/github")>(),
  collectActivity: vi.fn(),
  collectContributionCalendar: vi.fn(async () => undefined),
}));
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(element: ReactElement, options: ResponseInit) {
      super(JSON.stringify(element.props), options);
    }
  },
}));

/** A coleta devolve os instantes dos commits; o histograma por hora sai no cálculo. */
function collected(year: number, overrides: Partial<ReturnType<typeof sampleActivity>>) {
  const { hours: _hours, ...activity } = { ...sampleActivity(year), ...overrides };
  return { ...activity, commitTimes: [Date.UTC(year, 2, 1, 15)] };
}

describe("separação entre cards públicos e pessoais", () => {
  it.each(["retrospective", "personality", "roast"])("isola o card público e pessoal (%s)", async variant => {
    const user = `octocard-${variant}`;
    const context = { params: Promise.resolve({ user }) };
    const path = `http://localhost/api/card/${user}?format=landscape&year=2025&theme=pink&tz=Asia%2FTokyo&variant=${variant}`;
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    try {
      vi.mocked(collectActivity).mockImplementation(async ({ token, login, year }) => collected(year, {
        login,
        totalCommits: token === "public-fixture" ? 10 : 42,
        reviews: token === "public-fixture" ? 0 : 30,
      }));
      vi.mocked(getSession).mockResolvedValue({ login: user, token: "session-fixture" });

      const personal = await GET(new NextRequest(`${path}&scope=self`), context);
      expect(personal.headers.get("Cache-Control")).toBe("private, no-store");
      const personalProps = await personal.json();
      expect(personalProps.variant).toBe(variant);
      expect(personalProps.stats.commits).toBe(42);
      expect(personalProps.stats.archetype.id).toBe("reviewer");

      const publicWhileSignedIn = await GET(new NextRequest(`${path}&scope=public`), context);
      const publicProps = await publicWhileSignedIn.json();
      expect(publicWhileSignedIn.headers.get("Cache-Control")).toMatch(/^public,/);
      expect(publicProps.stats.commits).toBe(10);
      expect(publicProps.stats.archetype.id).toBe("architect");
      expect(publicProps.stats.year).toBe(2025);
      expect(publicProps.palette.label).toBe("Rosa");
      expect(collectActivity).toHaveBeenCalledWith({ login: user, token: "public-fixture", year: 2025 });
      // 15h UTC no fuso pedido (Tóquio, UTC+9) vira meia-noite.
      expect(publicProps.stats.peakHour).toBe(0);

      vi.mocked(getSession).mockResolvedValue(null);
      const anonymous = await GET(new NextRequest(`${path}&scope=public`), context);
      expect(await anonymous.json()).toEqual(publicProps);
      const forbidden = await GET(new NextRequest(`${path}&scope=self`), context);
      expect(forbidden.status).toBe(401);
      expect(forbidden.headers.get("Cache-Control")).toBe("private, no-store");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("só oferece personalidade e Roast para anos com commits", async () => {
    vi.stubEnv("GITHUB_TOKEN", "public-fixture");
    try {
      vi.mocked(collectActivity).mockImplementationOnce(async ({ login, year }) => collected(year, { login, totalCommits: 0, days: [] }));
      const context = { params: Promise.resolve({ user: "octocard-empty" }) };
      const path = "http://localhost/api/card/octocard-empty?year=2025&scope=public";
      for (const variant of ["personality", "roast"]) {
        const response = await GET(new NextRequest(`${path}&variant=${variant}`), context);
        expect(response.status).toBe(404);
        expect(response.headers.get("Cache-Control")).toBe("private, no-store");
      }
      expect((await GET(new NextRequest(path), context)).status).toBe(200);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("limita a geração de PNG e informa quando tentar novamente", async () => {
    vi.stubEnv("VERCEL", "1");
    try {
      const demo = { params: Promise.resolve({ user: "demo" }) };
      const request = new NextRequest("http://localhost/api/card/demo?scope=public", {
        headers: { "x-vercel-forwarded-for": "192.0.2.3" },
      });
      for (let i = 0; i < 24; i++) expect((await GET(request, demo)).status).toBe(200);
      const limited = await GET(request, demo);
      expect(limited.status).toBe(429);
      expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
      expect(limited.headers.get("Cache-Control")).toBe("private, no-store");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
