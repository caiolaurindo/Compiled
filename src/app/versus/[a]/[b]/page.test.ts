import { beforeEach, expect, it, vi } from "vitest";
import { getStats } from "@/lib/data";
import { computeStats, sampleActivity } from "@/lib/stats";
import VersusResult from "./page";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/data", () => ({
  getStats: vi.fn(),
  parseTimeZone: (timeZone: string) => timeZone,
}));

const searchParams = Promise.resolve({ year: "2025", tz: "Asia/Tokyo" });

beforeEach(() => vi.clearAllMocks());

it("busca os dois perfis pelo escopo público no mesmo ano e fuso", async () => {
  vi.mocked(getStats).mockResolvedValue(computeStats(sampleActivity(2025)));
  await VersusResult({ params: Promise.resolve({ a: "Conta-A", b: "Conta-B" }), searchParams });
  expect(getStats).toHaveBeenCalledTimes(2);
  expect(getStats).toHaveBeenCalledWith("conta-a", 2025, "Asia/Tokyo", "public");
  expect(getStats).toHaveBeenCalledWith("conta-b", 2025, "Asia/Tokyo", "public");
});

it("valida os dois logins antes de consultar o GitHub", async () => {
  await VersusResult({ params: Promise.resolve({ a: "conta-a", b: "inválido" }), searchParams });
  expect(getStats).not.toHaveBeenCalled();
});
