import { defaultPalette, type PaletteId } from "@/lib/brand";
import { isValidLogin } from "@/lib/github/login";
import type { YearStats } from "@/types/stats";

export function versusLogin(value: string | string[] | undefined): string | null {
  if (typeof value !== "string") return null;
  const login = value.trim().replace(/^@/, "");
  return isValidLogin(login) ? login.toLowerCase() : null;
}

export function versusPath(a: string, b: string, year: number, timeZone?: string, palette?: PaletteId): string {
  const query = new URLSearchParams({ year: String(year) });
  if (timeZone) query.set("tz", timeZone);
  if (palette && palette !== defaultPalette) query.set("theme", palette);
  return `/versus/${encodeURIComponent(a)}/${encodeURIComponent(b)}?${query}`;
}

function hourProfile({ hours, peakHour }: YearStats) {
  const total = hours.reduce((sum, count) => sum + count, 0);
  if (peakHour === null || hours.length !== 24 || total === 0) return null;
  return { peakHour, total, shares: hours.map(count => count / total) };
}

export function comparableMetrics(a: YearStats, b: YearStats) {
  const hoursA = hourProfile(a);
  const hoursB = hourProfile(b);
  const hours = hoursA && hoursB ? [hoursA, hoursB] as const : null;

  return {
    commits: [a.commits, b.commits] as const,
    streaks: a.longestStreak && b.longestStreak ? [a.longestStreak.length, b.longestStreak.length] as const : null,
    languages: a.languages.length > 0 && b.languages.length > 0 ? [a.languages, b.languages] as const : null,
    hours: hours && {
      profiles: hours,
      maxShare: Math.max(...hours[0].shares, ...hours[1].shares),
    },
  };
}
