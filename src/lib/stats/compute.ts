import type { CalendarDay, CommitHighlights, DayCount, LanguageShare, Level, RawActivity, Streak, YearStats } from "@/types/stats";
import { archetypeFor } from "./archetype";
import { daysBetween, daysOfYear, parseDate, weekdayMon } from "./dates";

/** Níveis por quartis dos dias com commit, como no grid de contribuições. */
export function levelsFor(days: DayCount[]): CalendarDay[] {
  const nonZero = days.map(d => d.count).filter(c => c > 0).sort((a, b) => a - b);
  const q = (p: number) => nonZero[Math.min(nonZero.length - 1, Math.floor(p * nonZero.length))] ?? 0;
  const [t1, t2, t3] = [q(0.25), q(0.5), q(0.75)];
  return days.map(d => {
    let level: Level = 0;
    if (d.count > 0) level = d.count <= t1 ? 1 : d.count <= t2 ? 2 : d.count <= t3 ? 3 : 4;
    return { ...d, level };
  });
}

export function longestStreak(days: DayCount[]): Streak | null {
  let best: Streak | null = null;
  let start = -1;
  days.forEach((d, i) => {
    if (d.count > 0) {
      if (start < 0) start = i;
      const length = i - start + 1;
      if (!best || length > best.length) best = { length, start: days[start].date, end: d.date };
    } else start = -1;
  });
  return best;
}

/** Arredonda porcentagens para inteiros que somam exatamente 100. */
export function roundShares(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map(v => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let rest = 100 - floors.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - floors[i], i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) floors[i]++; });
  return floors;
}

export function languageShares(repos: RawActivity["repos"], max = 4): LanguageShare[] {
  const byLang = new Map<string, number>();
  for (const r of repos) if (r.language && r.commits > 0) byLang.set(r.language, (byLang.get(r.language) ?? 0) + r.commits);
  const top = [...byLang].sort((a, b) => b[1] - a[1]).slice(0, max);
  const pct = roundShares(top.map(([, c]) => c));
  return top.map(([name], i) => ({ name, percent: pct[i] })).filter(l => l.percent > 0);
}

/** Quantas linguagens têm commits e qual delas concentra mais, para os arquétipos. */
function languageMix(repos: RawActivity["repos"]): { languageCount: number; topLanguage: { name: string; share: number } | null } {
  const byLang = new Map<string, number>();
  for (const r of repos) if (r.language && r.commits > 0) byLang.set(r.language, (byLang.get(r.language) ?? 0) + r.commits);
  const total = [...byLang.values()].reduce((a, b) => a + b, 0);
  const [top] = [...byLang].sort((a, b) => b[1] - a[1]);
  return { languageCount: byLang.size, topLanguage: top && total ? { name: top[0], share: top[1] / total } : null };
}

const argmax = (xs: number[]) => (xs.some(x => x > 0) ? xs.indexOf(Math.max(...xs)) : null);

function calendarDays(year: number, activity: DayCount[]): DayCount[] {
  const byDate = new Map<string, number>();
  for (const d of activity) byDate.set(d.date, (byDate.get(d.date) ?? 0) + d.count);
  return daysOfYear(year).map(date => ({ date, count: byDate.get(date) ?? 0 }));
}

function commitHighlights(raw: RawActivity, days: DayCount[], hours: number[], fridayCommits: number): CommitHighlights {
  const detailedCommits = days.reduce((sum, day) => sum + day.count, 0);

  const favorite = raw.repos.filter(repo => repo.isPublic && repo.commits > 0)
    .sort((a, b) => b.commits - a.commits || a.name.localeCompare(b.name))[0];
  return {
    midnightCommits: hours.slice(0, 6).reduce((sum, count) => sum + count, 0),
    sampledCommits: hours.reduce((sum, count) => sum + count, 0),
    fridayCommits,
    detailedCommits,
    favoriteProject: favorite ? { name: favorite.name, commits: favorite.commits } : null,
  };
}

export function computeStats(raw: RawActivity): YearStats {
  const lastDay = raw.asOf && raw.asOf.startsWith(String(raw.year)) ? raw.asOf : `${raw.year}-12-31`;
  const days = calendarDays(raw.year, raw.days.filter(day => day.date <= lastDay));
  const commits = raw.totalCommits ?? days.reduce((a, d) => a + d.count, 0);
  const elapsed = daysBetween(`${raw.year}-01-01`, lastDay) + 1;

  const weekdays = Array(7).fill(0);
  const months = Array(12).fill(0);
  let peakDay: DayCount | null = null;
  for (const d of days) {
    weekdays[weekdayMon(d.date)] += d.count;
    months[parseDate(d.date).getUTCMonth()] += d.count;
    if (d.count > 0 && (!peakDay || d.count > peakDay.count)) peakDay = d;
  }
  const topMonthIdx = argmax(months);
  const hours = raw.hours.length === 24 ? raw.hours : Array(24).fill(0);
  const streak = longestStreak(days);
  const favoriteWeekday = argmax(weekdays);
  const peakHour = argmax(hours);
  const repos = raw.repos.filter(r => r.commits > 0).length;

  return {
    login: raw.login,
    name: raw.name,
    avatarUrl: raw.avatarUrl,
    year: raw.year,
    commits,
    highlights: commitHighlights(raw, days, hours, weekdays[4]),
    ...(raw.contributions && {
      contributions: {
        total: raw.contributions.total,
        restricted: raw.contributions.restricted,
        calendar: levelsFor(calendarDays(raw.year, raw.contributions.days)),
      },
    }),
    perDay: elapsed > 0 ? commits / elapsed : 0,
    calendar: levelsFor(days),
    longestStreak: streak,
    peakDay,
    topMonth: topMonthIdx === null ? null : { month: topMonthIdx, count: months[topMonthIdx] },
    weekdays,
    favoriteWeekday,
    hours,
    peakHour,
    languages: languageShares(raw.repos),
    linesAdded: raw.linesAdded,
    linesRemoved: raw.linesRemoved,
    repos,
    prsMerged: raw.prsMerged,
    reviews: raw.reviews,
    archetype: archetypeFor({
      favoriteWeekday,
      peakHour,
      longestStreak: streak?.length ?? 0,
      linesAdded: raw.linesAdded,
      linesRemoved: raw.linesRemoved,
      repos,
      prsMerged: raw.prsMerged,
      reviews: raw.reviews,
      commits,
      peakDayCommits: peakDay?.count ?? 0,
      ...languageMix(raw.repos),
    }),
  };
}
