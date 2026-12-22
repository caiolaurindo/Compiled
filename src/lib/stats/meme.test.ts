import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import type { YearStats } from "@/types/stats";
import { computeStats } from "./compute";
import { memeFor } from "./meme";

const sparse = computeStats({
  login: "perfil",
  name: null,
  avatarUrl: null,
  year: 2026,
  totalCommits: 50,
  days: [],
  hours: Array(24).fill(0),
  linesAdded: 0,
  linesRemoved: 0,
  repos: [],
  prsMerged: 0,
  reviews: 0,
});

const cases: [string, Partial<YearStats>][] = [
  ["operador", {}],
  ["vibe", {}],
  ["junior", {}],
  ["estagiario", {}],
  ["trevas", { linesRemoved: 280 }],
  ["pleno", {}],
  ["gambiarra", { repos: 3, peakDay: { date: "2026-04-02", count: 14 } }],
  ["clt", { peakHour: 14, favoriteWeekday: 2 }],
  ["fantasma", { commits: 3 }],
  ["pedreiro", { linesAdded: 1200 }],
  ["apocalipse", { highlights: { ...sparse.highlights, fridayCommits: 5, detailedCommits: 20 } }],
  ["nasa", { repos: 12, linesAdded: 10_000 }],
  ["coruja", { peakHour: 23 }],
  ["enzo", { languages: [{ name: "JavaScript", percent: 60 }, { name: "CSS", percent: 30 }, { name: "Go", percent: 10 }] }],
  ["legado", { commits: 100, repos: 3, longestStreak: { length: 5, start: "2026-06-01", end: "2026-06-05" } }],
];

it.each(cases)("permite que %s saia para um perfil compatível e tenha áudio local", (id, stats) => {
  const path = `/audio/memes/${id}.mp3`;
  const results = Array.from({ length: 32 }, (_, index) => memeFor({ ...sparse, ...stats }, index / 32).audio);
  expect(results).toContain(path);
  expect(existsSync(new URL(`../../../public${path}`, import.meta.url))).toBe(true);
});

const standardTitles = ["Vibe Coder", "Dev Júnior", "O Estagiário", "Pleno de Schrödinger", "Operador de ChatGPT"];

it("sorteia entre todos os memes padrão para um perfil sem sinais específicos", () => {
  const results = [0.1, 0.3, 0.5, 0.7, 0.9].map(draw => memeFor(sparse, draw).title);
  expect(results).toEqual(standardTitles);
});

it("dá a mesma chance a cada meme compatível em rodadas do mesmo perfil", () => {
  const busy = {
    ...sparse,
    commits: 140,
    repos: 12,
    linesAdded: 10_000,
    peakDay: { date: "2026-04-02", count: 14 },
    peakHour: 23,
    languages: [{ name: "TypeScript", percent: 60 }, { name: "CSS", percent: 25 }, { name: "Go", percent: 15 }],
  };
  const results = Array.from({ length: 20 }, (_, index) => memeFor(busy, index / 20).title);
  const expected = [...standardTitles, "Full Gambiarra", "Pedreiro de Software", "Arquiteto de NASA", "Dev Coruja", "Enzo do JavaScript"];
  expect(new Set(results)).toEqual(new Set(expected));
  for (const title of expected) expect(results.filter(result => result === title)).toHaveLength(2);
});

it("permite Fantasma com poucos commits mesmo quando faltam datas detalhadas", () => {
  const lowActivity = { ...sparse, commits: 2 };
  expect(memeFor(lowActivity, 0.2).title).toBe("Dev Júnior");
  expect(memeFor(lowActivity, 0.9).title).toBe("Dev Fantasma");
});

it("permite Fantasma com pausas longas mesmo quando os commits se espalham pelo ano", () => {
  const calendar = ["01-03", "03-05", "07-02", "10-21"].map(date => ({
    date: `2026-${date}`, count: 2, level: 2 as const,
  }));
  expect(memeFor({ ...sparse, commits: 66, calendar }, 0.9).title).toBe("Dev Fantasma");
});

it.each([
  [{ name: "C", percent: 52 }, { name: "Java", percent: 18 }, { name: "HTML", percent: 16 }, { name: "JavaScript", percent: 14 }],
  [{ name: "TypeScript", percent: 50 }, { name: "JavaScript", percent: 30 }, { name: "CSS", percent: 20 }],
])("exige protagonismo de JS/TS e outra linguagem relevante para o Enzo", (...languages) => {
  const results = Array.from({ length: 20 }, (_, index) => memeFor({ ...sparse, languages }, index / 20).title);
  expect(new Set(results)).toEqual(new Set(standardTitles));
});

it("inclui os memes padrão no mesmo sorteio que um único meme específico", () => {
  const nightOwl = { ...sparse, peakHour: 23 };
  const results = Array.from({ length: 6 }, (_, index) => memeFor(nightOwl, (index + 0.5) / 6).title);
  expect(results).toEqual([...standardTitles, "Dev Coruja"]);
});
