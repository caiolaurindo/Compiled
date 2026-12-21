import type { DayCount, RawActivity } from "@/types/stats";
import { daysOfYear, parseDate, weekdayMon } from "./dates";

/**
 * Dados de demonstração (rota /demo e testes visuais), gerados de forma determinística.
 * Batem com o exemplo do card: 594 commits, pico de 23 em 14/out, sequência de 13 dias,
 * segunda como dia favorito e outubro como mês top.
 */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleDays(year: number, total: number): DayCount[] {
  const r = rng(year);
  const days = daysOfYear(year).map(date => {
    const m = parseDate(date).getUTCMonth();
    const dow = weekdayMon(date);
    const p = 0.34 + (dow === 0 ? 0.36 : 0) + (dow >= 5 ? -0.14 : 0) + (m === 9 ? 0.3 : 0) + (m === 8 || m === 10 ? 0.12 : 0) + (m === 0 || m === 6 ? -0.1 : 0);
    let count = 0;
    if (r() < p) count = 1 + Math.floor(r() * r() * (dow === 0 ? 9 : 6) * (m === 9 ? 1.6 : 1));
    return { date, count, m, dow };
  });
  const idx = (md: string) => days.findIndex(d => d.date === `${year}-${md}`);
  const s0 = idx("10-05"), s1 = idx("10-17"), peak = idx("10-14");
  for (let i = s0; i <= s1; i++) days[i].count = Math.max(days[i].count, 2);
  days[s0 - 1].count = 0;
  days[s1 + 1].count = 0;
  let run = 0;
  days.forEach((d, i) => {
    if (i >= s0 && i <= s1) return void (run = 0);
    run = d.count ? run + 1 : 0;
    if (run > 11) { d.count = 0; run = 0; }
  });
  days[peak].count = 23;
  const pool = days.filter((d, i) => i !== peak && d.count > 0);
  let sum = days.reduce((a, d) => a + d.count, 0);
  for (let k = 0; sum !== total && k < 20000; k++) {
    const d = pool[Math.floor(r() * pool.length)];
    const i = days.indexOf(d);
    const favored = d.dow === 0 || d.m === 9;
    if (sum < total && d.count < 16 && (favored || r() < 0.5)) { d.count++; sum++; }
    else if (sum > total && d.count > (i >= s0 && i <= s1 ? 2 : 1) && (!favored || r() < 0.3)) { d.count--; sum--; }
  }
  return days.map(({ date, count }) => ({ date, count }));
}

export function sampleActivity(year = 2026): RawActivity {
  const hours = [6, 3, 1, 0, 0, 0, 0, 1, 4, 12, 18, 20, 9, 14, 22, 25, 24, 21, 15, 26, 41, 63, 88, 70];
  const days = sampleDays(year, 594);
  const contributionDays = days.map(({ date, count }, i) => ({
    date, count: count + (i % 11 === 0 ? 1 : 0),
  }));
  return {
    login: "caiolaurindo",
    name: "Caio Laurindo",
    avatarUrl: null,
    year,
    days,
    contributions: {
      total: contributionDays.reduce((sum, day) => sum + day.count, 0),
      restricted: 0,
      days: contributionDays,
    },
    hours,
    linesAdded: 48_210,
    linesRemoved: 19_034,
    repos: [
      { name: "caiolaurindo/recompiled", commits: 190, language: "TypeScript", isPublic: true },
      { name: "api-gateway", commits: 96, language: "TypeScript" },
      { name: "design-system", commits: 82, language: "TypeScript" },
      { name: "landing", commits: 63, language: "JavaScript" },
      { name: "scripts", commits: 44, language: "JavaScript" },
      { name: "portfolio", commits: 41, language: "CSS" },
      { name: "css-lab", commits: 24, language: "CSS" },
      { name: "ml-sandbox", commits: 33, language: "Python" },
      { name: "scrapers", commits: 21, language: "Python" },
    ],
    prsMerged: 14,
    reviews: 6,
    asOf: `${year}-12-31`,
  };
}
