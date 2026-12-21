import { afterEach, expect, it, vi } from "vitest";
import { enforceRateLimit, RateLimitError } from "./rate-limit";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("limita a geração por cliente e permite tentar novamente após a janela", () => {
  vi.stubEnv("VERCEL", "1");
  vi.useFakeTimers();
  const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.1" });
  for (let i = 0; i < 24; i++) enforceRateLimit("card", headers);
  expect(() => enforceRateLimit("card", headers)).toThrow(RateLimitError);
  expect(() => enforceRateLimit("card", new Headers({ "x-vercel-forwarded-for": "192.0.2.2" }))).not.toThrow();
  vi.advanceTimersByTime(60_000);
  expect(() => enforceRateLimit("card", headers)).not.toThrow();
});
