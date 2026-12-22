import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import type { YearStats } from "@/types/stats";
import { collectActivity, collectContributionCalendar, GitHubError } from "@/lib/github";
import { isValidLogin } from "@/lib/github/login";
import { computeStats, sampleActivity } from "@/lib/stats";
import { getSession } from "@/lib/session";
import { DEMO_LOGIN } from "@/lib/retrospective";
import { enforceRateLimit } from "@/lib/rate-limit";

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
export async function getStatsView(login: string, year: number, timeZone = DEFAULT_TIMEZONE, scope: "auto" | "public" | "self" = "auto"): Promise<{ stats: YearStats; personal: boolean }> {
  if (login.toLowerCase() === DEMO_LOGIN) {
    if (scope === "self") throw new GitHubError("O exemplo está disponível como card público.", 404, "not_found");
    return { stats: computeStats(sampleActivity(year)), personal: false };
  }
  if (!isValidLogin(login)) throw new GitHubError("Usuário não encontrado.", 404, "not_found");

  const session = scope === "public" ? null : await getSession();
  const own = session && session.login.toLowerCase() === login.toLowerCase();
  if (scope === "self" && !own) {
    throw new GitHubError("Entre com o GitHub para baixar o card do seu perfil.", 401, "unauthorized");
  }
  const publicToken = process.env.GITHUB_TOKEN;
  const token = own ? session.token : publicToken;
  if (!token) throw new NoTokenError();

  const identity = own ? `self:${createHash("sha256").update(token).digest("hex")}` : "public";
  const key = `${identity}:${login.toLowerCase()}:${year}:${timeZone}`;
  const requestHeaders = process.env.VERCEL === "1" ? await headers() : undefined;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return { stats: await hit.value, personal: Boolean(own) };

  enforceRateLimit("collection", requestHeaders);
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
  value.catch(() => { if (cache.get(key)?.value === value) cache.delete(key); });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return { stats: await value, personal: Boolean(own) };
}

export async function getStats(...args: Parameters<typeof getStatsView>): Promise<YearStats> {
  return (await getStatsView(...args)).stats;
}
