/** Textos em português usados nas telas e no card. */

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Segunda (0) a domingo (6). */
export const WEEKDAYS = ["segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado", "domingo"];
export const WEEKDAYS_SHORT = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
export const WEEKDAY_LETTERS = ["s", "t", "q", "q", "s", "s", "d"];

/** Apelido para o horário de pico. */
export function hourNickname(hour: number): string {
  if (hour >= 21 || hour < 5) return "coruja";
  if (hour < 9) return "madrugador";
  if (hour < 18) return "horário comercial";
  return "pós-expediente";
}

/** 14/out */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d}/${MONTHS_SHORT[m - 1]}`;
}

/** 1,6 */
export function decimal(n: number, digits = 1): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

/** 48k, 1,2k, 950 */
export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10_000) return decimal(n / 1000, 1).replace(/,0$/, "") + "k";
  return Math.round(n / 1000) + "k";
}

/** 594 */
export function integer(n: number): string {
  return n.toLocaleString("pt-BR");
}
