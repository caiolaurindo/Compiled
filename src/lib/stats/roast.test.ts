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

  it("trata o singular e omite a piada quando não há commits", () => {
    expect(roastFor({ ...sample, longestStreak: null, commits: 1 })?.fact).toBe("1 commit no ano");
    expect(roastFor({ ...sample, commits: 0 })).toBeNull();
  });
});
