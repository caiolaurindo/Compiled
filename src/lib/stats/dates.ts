const DAY = 86_400_000;

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function parseDate(s: string): Date {
  return new Date(s + "T00:00:00Z");
}

/** Todos os dias de um ano (UTC), de 1/jan a 31/dez. */
export function daysOfYear(year: number): string[] {
  const out: string[] = [];
  for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += DAY) out.push(isoDate(new Date(t)));
  return out;
}

/** Dia da semana começando na segunda: 0 = segunda ... 6 = domingo. */
export function weekdayMon(date: string): number {
  return (parseDate(date).getUTCDay() + 6) % 7;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / DAY);
}
