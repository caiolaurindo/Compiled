import { expect, it } from "vitest";
import { cardPath, readPng } from "./card";

it("preserva ano, tema, formato e fuso nos downloads", () => {
  const path = cardPath("demo", {
    year: 2025, palette: "orange", format: "landscape", timeZone: "Asia/Tokyo", scope: "public", download: true,
  });
  expect(path).toBe("/api/card/demo?format=landscape&year=2025&theme=orange&tz=Asia%2FTokyo&scope=public&download=1");
});

it("recusa páginas de erro, respostas com tipo incorreto e PNGs incompletos", async () => {
  await expect(readPng(new Response("limite", { status: 429 }))).rejects.toThrow();
  await expect(readPng(new Response("<html></html>"))).rejects.toThrow();
  await expect(readPng(new Response(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), {
    headers: { "Content-Type": "image/png" },
  }))).rejects.toThrow();
});
