import { describe, expect, it } from "vitest";
import { personalityMatrix } from "@/lib/cells/personalities";
import { computeStats, languageShares, longestStreak, roundShares } from "./compute";
import { archetypeFor, type ArchetypeInput } from "./archetype";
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
  const base: ArchetypeInput = { favoriteWeekday: 0, peakHour: 22, longestStreak: 13, linesAdded: 48_000, linesRemoved: 19_000, repos: 9, prsMerged: 14, reviews: 6, commits: 594, peakDayCommits: 23, languageCount: 4, topLanguage: { name: "TypeScript", share: 0.62 } };
  it("arquiteto de segunda-feira", () => {
    expect(archetypeFor(base).title).toBe("O arquiteto de segunda-feira");
  });
  it("fim de semana", () => {
    expect(archetypeFor({ ...base, favoriteWeekday: 6 }).title).toBe("O arquiteto de fim de semana");
  });
  it("aplica a prioridade definida quando mais de uma regra é atendida", () => {
    const all: ArchetypeInput = {
      ...base, reviews: 12, prsMerged: 8, longestStreak: 30, peakDayCommits: 40, repos: 15, languageCount: 6,
      linesAdded: 20_000, linesRemoved: 20_001, topLanguage: { name: "Go", share: 0.9 },
    };
    const noReviewer = { ...all, reviews: 11 };
    const noCleaner = { ...noReviewer, linesRemoved: 20_000 };
    const noMarathoner = { ...noCleaner, longestStreak: 29 };
    const noSprinter = { ...noMarathoner, peakDayCommits: 39 };
    const noExplorer = { ...noSprinter, repos: 14 };
    const noPolyglot = { ...noExplorer, languageCount: 5 };
    const noArchitect = { ...noPolyglot, linesAdded: 19_999, linesRemoved: 0 };
    const noNightOwl = { ...noArchitect, peakHour: 8 };
    const noEarlyBird = { ...noNightOwl, peakHour: 9 };
    const noSpecialist = { ...noEarlyBird, topLanguage: { name: "Go", share: 0.89 } };

    const results = [
      all, noReviewer, noCleaner, noMarathoner, noSprinter, noExplorer, noPolyglot, noArchitect, noNightOwl, noEarlyBird, noSpecialist,
    ].map(archetypeFor);
    expect(results.map(role => role.id)).toEqual([
      "reviewer", "cleaner", "marathoner", "sprinter", "explorer", "polyglot", "architect", "night-owl", "early-bird", "specialist", "builder",
    ]);
    expect(results.map(role => role.reason)).toEqual([
      "12 revisões de PR · 8 PRs mesclados",
      "20.001 linhas removidas na amostra, mais que adicionadas",
      "30 dias seguidos com commits",
      "40 commits em um único dia",
      "Commits em 15 repositórios",
      "Commits em 6 linguagens",
      "20.000 linhas adicionadas na amostra",
      "Pico de commits na amostra: 22h",
      "Pico de commits na amostra: 8h",
      "90% dos commits em Go",
      "594 commits no ano",
    ]);

    const illustrations = results.map(role => personalityMatrix(role.id));
    expect(new Set(illustrations.map(matrix => JSON.stringify(matrix))).size).toBe(11);
    for (const matrix of illustrations) {
      expect(matrix).toHaveLength(15);
      for (const row of matrix) {
        expect(row).toHaveLength(15);
      }
      expect(new Set(matrix.flat())).toEqual(new Set([-1, 1, 2, 3, 4]));
    }
  });

  it.each([0, 4, 22, 23])("reconhece %sh como pico noturno", peakHour => {
    expect(archetypeFor({ ...base, linesAdded: 0, linesRemoved: 0, peakHour }).id).toBe("night-owl");
  });

  it.each([5, 6, 8])("reconhece %sh como madrugada produtiva", peakHour => {
    expect(archetypeFor({ ...base, linesAdded: 0, linesRemoved: 0, peakHour }).id).toBe("early-bird");
  });

  it("só chama de especialista quem tem volume de commits", () => {
    const focused = { ...base, linesAdded: 0, linesRemoved: 0, peakHour: 14, topLanguage: { name: "Rust", share: 1 } };
    expect(archetypeFor(focused).id).toBe("specialist");
    expect(archetypeFor({ ...focused, commits: 199 }).id).toBe("builder");
  });

  it("usa o primeiro dia e horário na ordem cronológica quando há empate", () => {
    const hours = Array(24).fill(0);
    hours[5] = hours[22] = 3;
    const stats = computeStats({
      ...sampleActivity(2025),
      days: [{ date: "2025-01-07", count: 3 }, { date: "2025-01-06", count: 3 }],
      hours,
      linesAdded: 0,
      linesRemoved: 0,
    });
    expect(stats.peakHour).toBe(5);
    expect(stats.archetype.title).toBe("O madrugador de segunda-feira");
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
