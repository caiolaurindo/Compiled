import type { CalendarDay } from "@/types/stats";
import { weekdayMon } from "@/lib/stats/dates";

/** Posição de cada dia do ano num grid de semanas (colunas) × dias (linhas, segunda a domingo). */
export function yearLayout(calendar: CalendarDay[]) {
  const offset = calendar.length ? weekdayMon(calendar[0].date) : 0;
  const weeks = Math.ceil((calendar.length + offset) / 7);
  const pos = (i: number) => ({ col: Math.floor((i + offset) / 7), row: (i + offset) % 7 });
  /** Nível em (coluna, linha), ou null fora do ano. */
  const levelAt = (col: number, row: number) => {
    const i = col * 7 + row - offset;
    return i < 0 || i >= calendar.length ? null : calendar[i].level;
  };
  const indexOf = (date: string) => calendar.findIndex(d => d.date === date);
  return { offset, weeks, pos, levelAt, indexOf };
}
