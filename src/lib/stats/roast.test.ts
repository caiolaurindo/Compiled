import { describe, expect, it } from "vitest";
import { computeStats } from "./compute";
import { roastFor } from "./roast";
import { sampleActivity } from "./sample";

describe("modo Roast", () => {
  const sample = computeStats(sampleActivity(2025));

  it("só brinca com a madrugada quando o pico e a amostra sustentam o recorte", () => {
    expect(roastFor({ ...sample, peakHour: 3 })?.fact).toBe("10 commits entre 0h e 5h59 na amostra");
    expect(roastFor(sample)?.fact).toMatch(/dias seguidos/);
  });

  it("justifica a piada de sexta com os commits registrados no dia favorito", () => {
    const stats = { ...sample, longestStreak: null, favoriteWeekday: 4 };
    expect(roastFor(stats)?.fact).toBe(`${stats.highlights.fridayCommits} commits registrados às sextas, seu dia mais ativo`);
    expect(roastFor({ ...stats, favoriteWeekday: 0 })?.fact).toBe("594 commits no ano");
  });

  it("escolhe a piada de cada recorte novo", () => {
    const quiet = { ...sample, longestStreak: null };
    const cases: [Partial<typeof sample>, RegExp][] = [
      [{ peakDay: { date: "2025-03-09", count: 61 } }, /^61 commits em 9\/mar$/],
      [{ linesAdded: 800, linesRemoved: 5_000 }, /^5\.000 linhas removidas e 800 adicionadas/],
      [{ weekdays: [10, 10, 10, 10, 10, 30, 20] }, /^50% dos 594 commits caíram no fim de semana$/],
      [{ reviews: 30, prsMerged: 4 }, /^30 revisões de PR · 4 PRs mesclados$/],
      [{ topMonth: { month: 2, count: 300 } }, /^51% dos commits do ano em março$/],
      [{ repos: 18 }, /^Commits em 18 repositórios$/],
      [{ peakHour: 7 }, /^Pico de commits às 7h na amostra$/],
      [{ peakHour: 12 }, /^Pico de commits ao meio-dia/],
      [{ commits: 12 }, /^12 commits no ano$/],
    ];
    for (const [override, fact] of cases) expect(roastFor({ ...quiet, ...override })?.fact).toMatch(fact);
    expect(roastFor({ ...quiet, commits: 12 })?.joke).toMatch(/trilha sonora/);
  });

  it("não chama de dia recorde um pico comum para o ritmo da pessoa", () => {
    const busy = { ...sample, longestStreak: null, perDay: 5, peakDay: { date: "2025-03-09", count: 45 } };
    expect(roastFor(busy)?.fact).toBe("594 commits no ano");
  });

  it("trata o singular e omite a piada quando não há commits", () => {
    expect(roastFor({ ...sample, longestStreak: null, commits: 1 })?.fact).toBe("1 commit no ano");
    expect(roastFor({ ...sample, commits: 0 })).toBeNull();
  });
});
