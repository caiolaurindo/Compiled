import { describe, expect, it } from "vitest";
import { computeStats, sampleActivity } from "./stats";
import { comparableMetrics, versusLogin, versusPath } from "./versus";

describe("comparação de perfis", () => {
  const sample = computeStats(sampleActivity(2025));

  it("preserva o ano e o fuso e valida os nomes de usuário", () => {
    expect(versusLogin(" @Nome-Teste ")).toBe("nome-teste");
    expect(versusLogin("../outro")).toBeNull();
    expect(versusLogin(["a", "b"])).toBeNull();
    expect(versusPath("a", "b", 2025, "Asia/Tokyo")).toBe("/versus/a/b?year=2025&tz=Asia%2FTokyo");
  });

  it("leva o tema escolhido e omite o tema padrão", () => {
    expect(versusPath("a", "b", 2025, undefined, "pink")).toBe("/versus/a/b?year=2025&theme=pink");
    expect(versusPath("a", "b", 2025, undefined, "green")).toBe("/versus/a/b?year=2025");
  });

  it("omite as métricas que só um perfil tem e conserva o total zero", () => {
    const inactive = { ...sample, commits: 0, longestStreak: null, languages: [], peakHour: null };
    expect(comparableMetrics(sample, inactive)).toEqual({ commits: [594, 0], streaks: null, languages: null, hours: null });
    expect(comparableMetrics(inactive, sample).commits).toEqual([0, 594]);
  });

  it("usa proporções dos horários em uma escala comum apesar dos tamanhos de amostra diferentes", () => {
    const double = { ...sample, hours: sample.hours.map(count => count * 2) };
    const { hours, streaks, languages } = comparableMetrics(sample, double);
    expect(hours?.profiles[1].total).toBe(sample.highlights.sampledCommits * 2);
    expect(hours?.profiles[0].shares).toEqual(hours?.profiles[1].shares);
    expect(hours?.maxShare).toBe(Math.max(...sample.hours) / sample.highlights.sampledCommits);
    expect(streaks).toEqual([13, 13]);
    expect(languages?.[0]).toEqual(sample.languages);
  });
});
