import { expect, it } from "vitest";
import { cardFilename, cardPath, parseCardVariant, readPng } from "./card";

it("preserva ano, tema, formato e fuso nos downloads", () => {
  const path = cardPath("demo", {
    year: 2025, palette: "orange", format: "landscape", timeZone: "Asia/Tokyo", scope: "public", download: true,
  });
  expect(path).toBe("/api/card/demo?format=landscape&year=2025&theme=orange&tz=Asia%2FTokyo&scope=public&download=1");
});

it("identifica o card de personalidade no endereço e no nome do arquivo", () => {
  const variant = parseCardVariant("personality");
  const path = cardPath("demo", {
    year: 2025, palette: "blue", format: "story", timeZone: "Asia/Tokyo", scope: "self", variant, download: true,
  });
  expect(path).toBe("/api/card/demo?format=story&year=2025&theme=blue&tz=Asia%2FTokyo&scope=self&variant=personality&download=1");
  expect(cardFilename("demo", 2025, "story", variant)).toBe("recompiled-demo-2025-personalidade-story.png");
  expect(parseCardVariant("invalido")).toBe("retrospective");
});

it("recusa páginas de erro, respostas com tipo incorreto e PNGs incompletos", async () => {
  await expect(readPng(new Response("limite", { status: 429 }))).rejects.toThrow();
  await expect(readPng(new Response("<html></html>"))).rejects.toThrow();
  await expect(readPng(new Response(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), {
    headers: { "Content-Type": "image/png" },
  }))).rejects.toThrow();
});
