import { afterEach, expect, it, vi } from "vitest";
import { graphql } from "./client";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("respeita o Retry-After do GitHub sem bloquear outro token", async () => {
  vi.useFakeTimers();
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { "Retry-After": "30" } }))
    .mockImplementation(async () => Response.json({ data: { ok: true } }));
  vi.stubGlobal("fetch", fetchMock);

  await expect(graphql("limitado", "query", {})).rejects.toMatchObject({ status: 429, retryAfter: 30 });
  vi.advanceTimersByTime(15_000);
  await expect(graphql("limitado", "query", {})).rejects.toMatchObject({ status: 429, retryAfter: 15 });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await expect(graphql("outro", "query", {})).resolves.toEqual({ ok: true });
  vi.advanceTimersByTime(15_000);
  await expect(graphql("limitado", "query", {})).resolves.toEqual({ ok: true });
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it("aproveita a última resposta válida e aguarda a renovação da cota", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-21T12:00:00Z"));
  const reset = String(Date.now() / 1000 + 120);
  const fetchMock = vi.fn(async () => Response.json({ data: { ok: true } }, {
    headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset },
  }));
  vi.stubGlobal("fetch", fetchMock);

  await expect(graphql("cota-esgotada", "query", {})).resolves.toEqual({ ok: true });
  await expect(graphql("cota-esgotada", "query", {})).rejects.toMatchObject({ status: 429, retryAfter: 120 });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it("limita rajadas de consultas e libera as vagas ao terminar", async () => {
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  const fetchMock = vi.fn(async () => {
    await waiting;
    return Response.json({ data: { ok: true } });
  });
  vi.stubGlobal("fetch", fetchMock);
  const active = Array.from({ length: 48 }, () => graphql("rajada", "query", {}));
  try {
    await expect(graphql("rajada", "query", {})).rejects.toMatchObject({ status: 429, retryAfter: 5 });
    expect(fetchMock).toHaveBeenCalledTimes(48);
  } finally {
    release();
    await Promise.all(active);
  }
  await expect(graphql("rajada", "query", {})).resolves.toEqual({ ok: true });
});
