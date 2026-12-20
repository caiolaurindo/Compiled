import { parsePalette, type PaletteId } from "@/lib/brand";

export const DEMO_LOGIN = "demo";
export const FIRST_YEAR = 2008;

export function currentYear(): number {
  return new Date().getUTCFullYear();
}

export function parseYear(value: string | null | undefined): number {
  const year = Number(value);
  const latest = currentYear();
  return Number.isInteger(year) && year >= FIRST_YEAR && year <= latest ? year : latest;
}

export interface RetrospectiveOptions {
  year: number;
  palette: PaletteId;
}

export function parseRetrospectiveOptions(params: URLSearchParams): RetrospectiveOptions {
  return { year: parseYear(params.get("year")), palette: parsePalette(params.get("theme")) };
}

function retrospectiveQuery({ year, palette }: RetrospectiveOptions): URLSearchParams {
  return new URLSearchParams({ year: String(year), theme: palette });
}

export function retrospectivePath(login: string, options: RetrospectiveOptions & { timeZone?: string }): string {
  const query = retrospectiveQuery(options);
  if (options.timeZone) query.set("tz", options.timeZone);
  return `/${encodeURIComponent(login)}?${query}`;
}

export function retrospectiveLoginPath(options: RetrospectiveOptions): string {
  return `/api/auth/login?${retrospectiveQuery(options)}`;
}
