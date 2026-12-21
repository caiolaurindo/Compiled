import { describe, expect, it } from "vitest";
import { barRects, loopWithFade, planSeconds, soundtrackFor, SOUNDTRACKS, VIDEO_STILL_DURATION, videoFilename, videoPlan } from "./video";

describe("videoPlan", () => {
  const slides = [
    { id: "intro" },
    { id: "year", duration: 8000 },
    { id: "empty", duration: null },
    { id: "archetype", duration: 10000 },
  ];

  it("mantém a ordem dos stories e só as telas escolhidas", () => {
    const plan = videoPlan(slides, new Set(["archetype", "intro"]));
    expect(plan.map(s => s.id)).toEqual(["intro", "archetype"]);
  });

  it("usa a duração da tela e o padrão quando ela não avança sozinha", () => {
    const plan = videoPlan(slides, new Set(["year", "empty"]), 30);
    expect(plan).toEqual([
      { id: "year", duration: 8000, frames: 240 },
      { id: "empty", duration: VIDEO_STILL_DURATION, frames: 195 },
    ]);
    expect(planSeconds(plan, 30)).toBeCloseTo(14.5);
  });

  it("retorna vazio sem seleção", () => {
    expect(videoPlan(slides, new Set())).toEqual([]);
  });
});

describe("loopWithFade", () => {
  it("repete a trilha e termina em silêncio", () => {
    const out = loopWithFade(new Float32Array([1, 1, 1]), 10, 4, 1);
    expect(out.length).toBe(10);
    expect(Array.from(out.slice(0, 6))).toEqual([1, 1, 1, 1, 1, 1]);
    expect(Array.from(out.slice(6))).toEqual([1, 0.75, 0.5, 0.25]);
  });

  it("pode começar no meio da trilha e dar a volta", () => {
    const out = loopWithFade(new Float32Array([0, 0.1, 0.2, 0.3]), 4, 2, 0, 1);
    expect(Array.from(out)).toEqual([0.2, 0.3, 0, 0.1].map(Math.fround));
  });

  it("lida com trilha vazia", () => {
    expect(Array.from(loopWithFade(new Float32Array(), 3, 44100))).toEqual([0, 0, 0]);
  });
});

describe("barRects", () => {
  it("ocupa a largura do palco com margens e espaços iguais", () => {
    const bars = barRects(3, 100, 1);
    expect(bars).toHaveLength(3);
    expect(bars[0].x).toBeCloseTo(4);
    expect(bars[0].y).toBeCloseTo(3.6);
    expect(bars[2].x + bars[2].width).toBeCloseTo(96);
    expect(bars[1].x - (bars[0].x + bars[0].width)).toBeCloseTo(1.2);
  });

  it("retorna vazio sem telas", () => {
    expect(barRects(0)).toEqual([]);
  });
});

describe("soundtrackFor", () => {
  it("toca a trilha de Natal só em dezembro", () => {
    expect(soundtrackFor(new Date(2026, 11, 1))).toBe(SOUNDTRACKS.christmas);
    expect(soundtrackFor(new Date(2026, 11, 31, 23, 59))).toBe(SOUNDTRACKS.christmas);
    expect(soundtrackFor(new Date(2026, 10, 30, 23, 59))).toBe(SOUNDTRACKS.lofi);
    expect(soundtrackFor(new Date(2027, 0, 1))).toBe(SOUNDTRACKS.lofi);
  });
});

describe("videoFilename", () => {
  it("inclui a tela no nome do arquivo", () => {
    expect(videoFilename("demo", 2025, "streak")).toBe("recompiled-demo-2025-streak.mp4");
  });
});
