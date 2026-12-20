import "server-only";
import type { YearStats } from "@/types/stats";
import { collectActivity, collectContributionCalendar, GitHubError } from "@/lib/github";
import { isValidLogin } from "@/lib/github/login";
import { computeStats, sampleActivity } from "@/lib/stats";
import { getSession } from "@/lib/session";
import { DEMO_LOGIN } from "@/lib/retrospective";

export const DEFAULT_TIMEZONE = "America/Sao_Paulo";
const TTL = 60 * 60 * 1000; // 1 hora

export class NoTokenError extends Error {
  constructor() {
    super("Nenhum token configurado: entre com o GitHub ou defina GITHUB_TOKEN.");
  }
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
  const publicToken = process.env.GITHUB_TOKEN;
  const token = own ? session.token : publicToken;
  if (!token) throw new NoTokenError();

  const key = `${own ? "self" : "public"}:${login.toLowerCase()}:${year}:${timeZone}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const publicCalendar = own && publicToken && publicToken !== token
    ? collectContributionCalendar(publicToken, login, year).catch(() => undefined)
    : undefined;
  const value = Promise.all([collectActivity({ token, login, year, timeZone }), publicCalendar])
    .then(([activity, publicContributions]) => {
      // Preserva o calendário público se a sessão retornar menos contribuições.
      if (publicContributions && publicContributions.total > (activity.contributions?.total ?? 0)) {
        return computeStats({ ...activity, contributions: publicContributions });
      }
      return computeStats(activity);
    });
  cache.set(key, { at: Date.now(), value });
  value.catch(() => cache.delete(key));
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value;
}
