import { describe, expect, it } from "vitest";
import { computeStats, languageShares, longestStreak, roundShares } from "./compute";
import { archetypeFor } from "./archetype";
import { sampleActivity } from "./sample";
import { hourNickname, compact, shortDate, decimal } from "./labels";

describe("longestStreak", () => {
  it("encontra a maior sequência de dias com commit", () => {
    const days = [1, 1, 0, 1, 1, 1, 0, 2].map((count, i) => ({ date: `2026-01-0${i + 1}`, count }));
    expect(longestStreak(days)).toEqual({ length: 3, start: "2026-01-04", end: "2026-01-06" });
  });
  it("devolve null sem commits", () => {
    expect(longestStreak([{ date: "2026-01-01", count: 0 }])).toBeNull();
  });
});

describe("roundShares", () => {
  it("soma sempre 100", () => {
    expect(roundShares([1, 1, 1]).reduce((a, b) => a + b)).toBe(100);
    expect(roundShares([368, 107, 65, 54])).toEqual([62, 18, 11, 9]);
  });
});

describe("languageShares", () => {
  it("agrupa por linguagem e pega as quatro maiores", () => {
    const shares = languageShares([
      { name: "a", commits: 10, language: "Go" },
      { name: "b", commits: 5, language: "Go" },
      { name: "c", commits: 5, language: "Rust" },
      { name: "d", commits: 3, language: null },
    ]);
    expect(shares).toEqual([{ name: "Go", percent: 75 }, { name: "Rust", percent: 25 }]);
  });
});

describe("archetypeFor", () => {
  const base = { favoriteWeekday: 0, peakHour: 22, longestStreak: 13, linesAdded: 48_000, linesRemoved: 19_000, repos: 9, prsMerged: 14, reviews: 6, commits: 594 };
  it("arquiteto de segunda-feira", () => {
    expect(archetypeFor(base).title).toBe("O arquiteto de segunda-feira");
  });
  it("fim de semana", () => {
    expect(archetypeFor({ ...base, favoriteWeekday: 6 }).title).toBe("O arquiteto de fim de semana");
  });
  it("revisor tem prioridade", () => {
    expect(archetypeFor({ ...base, reviews: 40 }).title).toBe("O revisor de segunda-feira");
  });
});

describe("labels", () => {
  it("formata em pt-BR", () => {
    expect(hourNickname(22)).toBe("coruja");
    expect(compact(48_210)).toBe("48k");
    expect(compact(1_200)).toBe("1,2k");
    expect(shortDate("2026-10-14")).toBe("14/out");
    expect(decimal(1.63)).toBe("1,6");
  });
});

describe("computeStats com os dados de demonstração", () => {
  const s = computeStats(sampleActivity(2026));
  it("bate com o exemplo do card", () => {
    expect(s.commits).toBe(594);
    expect(decimal(s.perDay)).toBe("1,6");
    expect(s.peakDay).toEqual({ date: "2026-10-14", count: 23 });
    expect(s.longestStreak?.length).toBe(13);
    expect(s.favoriteWeekday).toBe(0);
    expect(s.topMonth?.month).toBe(9);
    expect(s.peakHour).toBe(22);
    expect(s.repos).toBe(9);
    expect(s.languages).toEqual([
      { name: "TypeScript", percent: 62 },
      { name: "JavaScript", percent: 18 },
      { name: "CSS", percent: 11 },
      { name: "Python", percent: 9 },
    ]);
    expect(s.archetype.title).toBe("O arquiteto de segunda-feira");
    expect(s.calendar).toHaveLength(365);
  });

  it("usa o total anual sem atribuir commits a dias que não foram detalhados", () => {
    const stats = computeStats({
      ...sampleActivity(2025),
      totalCommits: 1200,
      days: [{ date: "2025-03-18", count: 615 }],
    });
    expect(stats.commits).toBe(1200);
    expect(stats.perDay).toBeCloseTo(1200 / 365);
    expect(stats.peakDay).toEqual({ date: "2025-03-18", count: 615 });
    expect(stats.calendar.reduce((sum, day) => sum + day.count, 0)).toBe(615);
  });

  it("mantém o calendário do GitHub separado do calendário de commits", () => {
    const stats = computeStats({
      ...sampleActivity(2026),
      totalCommits: 651,
      days: [{ date: "2026-03-18", count: 3 }],
      contributions: {
        total: 933,
        restricted: 199,
        days: [{ date: "2026-03-18", count: 8 }, { date: "2025-12-31", count: 4 }],
      },
    });
    expect(stats.commits).toBe(651);
    expect(stats.peakDay?.count).toBe(3);
    expect(stats.contributions?.total).toBe(933);
    expect(stats.contributions?.restricted).toBe(199);
    expect(stats.contributions?.calendar.find(day => day.date === "2026-03-18")?.count).toBe(8);
    expect(stats.contributions?.calendar).toHaveLength(365);
  });
});

describe("recortes de commits", () => {
  it("conta madrugadas e sextas no recorte correto e escolhe apenas projetos públicos", () => {
    const hours = Array(24).fill(0);
    hours[0] = 2;
    hours[5] = 3;
    hours[6] = 7;
    const stats = computeStats({
      ...sampleActivity(2026),
      asOf: "2026-01-05",
      days: [
        { date: "2026-01-02", count: 10 },
        { date: "2026-01-05", count: 5 },
        { date: "2026-01-09", count: 20 },
      ],
      hours,
      repos: [
        { name: "org/privado", commits: 30, language: null, isPublic: false },
        { name: "org/visibilidade-incerta", commits: 25, language: null },
        { name: "org/publico", commits: 8, language: null, isPublic: true },
      ],
    });
    expect(stats.highlights).toEqual({
      midnightCommits: 5, sampledCommits: 12, fridayCommits: 10, detailedCommits: 15,
      favoriteProject: { name: "org/publico", commits: 8 },
    });
    expect(stats.perDay).toBe(3);
    expect(stats.calendar.find(day => day.date === "2026-01-09")?.count).toBe(0);
  });

  it("não inventa recortes para um ano sem atividade", () => {
    const stats = computeStats({
      ...sampleActivity(2025),
      days: [],
      hours: Array(24).fill(0),
      repos: [],
      contributions: undefined,
    });
    expect(stats.commits).toBe(0);
    expect(stats.peakHour).toBeNull();
    expect(stats.highlights).toEqual({
      midnightCommits: 0, sampledCommits: 0, fridayCommits: 0, detailedCommits: 0, favoriteProject: null,
    });
  });
});
