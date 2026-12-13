import "server-only";
import type { YearStats } from "@/types/stats";
import { collectActivity, GitHubError } from "@/lib/github";
import { computeStats, sampleActivity } from "@/lib/stats";
import { getSession } from "@/lib/session";

export const DEMO_LOGIN = "demo";
export const DEFAULT_TIMEZONE = "America/Sao_Paulo";
const TTL = 60 * 60 * 1000; // 1 hora

export class NoTokenError extends Error {
  constructor() {
    super("Nenhum token configurado: entre com o GitHub ou defina GITHUB_TOKEN.");
  }
}

export function currentYear(): number {
  return new Date().getUTCFullYear();
}

/** Ano válido a partir de um parâmetro de URL; cai no ano atual. */
export function parseYear(value: string | null | undefined): number {
  const y = Number(value);
  return Number.isInteger(y) && y >= 2008 && y <= currentYear() ? y : currentYear();
}

export function parseTimeZone(value: string | null | undefined): string {
  if (!value) return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
export const isValidLogin = (login: string) => LOGIN_RE.test(login);

const cache = new Map<string, { at: number; value: Promise<YearStats> }>();

/**
 * Estatísticas de um usuário num ano.
 * Se quem pede é o próprio usuário logado, usa o token dele (inclui o que só ele vê);
 * senão usa o token do servidor e só dados públicos.
 */
export async function getStats(login: string, year: number, timeZone = DEFAULT_TIMEZONE): Promise<YearStats> {
  if (login.toLowerCase() === DEMO_LOGIN) return computeStats(sampleActivity(year));
  if (!isValidLogin(login)) throw new GitHubError("Usuário não encontrado.", 404, "not_found");

  const session = await getSession();
  const own = session && session.login.toLowerCase() === login.toLowerCase();
  const token = own ? session.token : process.env.GITHUB_TOKEN;
  if (!token) throw new NoTokenError();

  const key = `${own ? "self" : "public"}:${login.toLowerCase()}:${year}:${timeZone}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const value = collectActivity({ token, login, year, timeZone }).then(computeStats);
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value;
}
