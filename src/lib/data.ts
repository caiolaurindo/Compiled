import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import type { YearStats } from "@/types/stats";
import { collectActivity, collectContributionCalendar, GitHubError, hoursIn, type CollectedActivity } from "@/lib/github";
import { isValidLogin } from "@/lib/github/login";
import { computeStats, sampleActivity } from "@/lib/stats";
import { getSession } from "@/lib/session";
import { currentYear, DEMO_LOGIN } from "@/lib/retrospective";
import { enforceRateLimit } from "@/lib/rate-limit";
import { sharedGet, sharedSet, sharedStoreEnabled } from "@/lib/shared-store";

export const DEFAULT_TIMEZONE = "America/Sao_Paulo";
const HOUR = 60 * 60 * 1000;
/** O ano corrente ainda muda; anos passados, não. */
const CURRENT_YEAR_TTL = HOUR;
const PAST_YEAR_TTL = 24 * HOUR;
/** Logins inexistentes não voltam a consultar o GitHub a cada acesso. */
const NOT_FOUND_TTL = 10 * 60 * 1000;
const MAX_ENTRIES = 300;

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

const isNotFound = (error: unknown) => error instanceof GitHubError && error.kind === "not_found";
const ttlFor = (year: number) => (year < currentYear() ? PAST_YEAR_TTL : CURRENT_YEAR_TTL);

/** Coletas em memória, por identidade, login e ano. O fuso entra só no cálculo. */
const cache = new Map<string, { at: number; ttl: number; value: Promise<CollectedActivity> }>();

/** Cabeçalhos da requisição atual, para o limite por cliente; fora de uma requisição, nenhum. */
async function incomingHeaders(): Promise<Headers | null> {
  try {
    return await headers();
  } catch {
    return null;
  }
}

type SharedEntry = { activity: CollectedActivity } | { notFound: true };

/** Perfil público com o token do servidor: passa pelo cache compartilhado, se houver. */
async function collectPublic(token: string, login: string, year: number, requestHeaders: Headers | null): Promise<CollectedActivity> {
  const sharedKey = `compiled:activity:${login.toLowerCase()}:${year}`;
  const shared = sharedStoreEnabled();
  if (shared) {
    const hit = await sharedGet<SharedEntry>(sharedKey).catch(() => null);
    if (hit && "notFound" in hit) throw new GitHubError("Usuário não encontrado.", 404, "not_found");
    if (hit) return hit.activity;
  }

  await enforceRateLimit("collection", requestHeaders);
  try {
    const activity = await collectActivity({ token, login, year });
    if (shared) void sharedSet(sharedKey, { activity } satisfies SharedEntry, ttlFor(year) / 1000).catch(() => {});
    return activity;
  } catch (error) {
    if (shared && isNotFound(error)) void sharedSet(sharedKey, { notFound: true } satisfies SharedEntry, NOT_FOUND_TTL / 1000).catch(() => {});
    throw error;
  }
}

/** O próprio perfil, com o token da sessão: fica só na memória desta instância. */
async function collectOwn(token: string, publicToken: string | undefined, login: string, year: number, requestHeaders: Headers | null) {
  await enforceRateLimit("collection-self", requestHeaders);
  const publicCalendar = publicToken && publicToken !== token
    ? collectContributionCalendar(publicToken, login, year).catch(() => undefined)
    : undefined;
  const [activity, publicContributions] = await Promise.all([collectActivity({ token, login, year }), publicCalendar]);
  // Preserva o calendário público se a sessão retornar menos contribuições.
  if (publicContributions && publicContributions.total > (activity.contributions?.total ?? 0)) {
    return { ...activity, contributions: publicContributions };
  }
  return activity;
}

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
  const key = `${identity}:${login.toLowerCase()}:${year}`;
  let entry = cache.get(key);
  if (!entry || Date.now() - entry.at >= entry.ttl) {
    const requestHeaders = await incomingHeaders();
    const value = own
      ? collectOwn(token, publicToken, login, year, requestHeaders)
      : collectPublic(token, login, year, requestHeaders);
    const created = { at: Date.now(), ttl: ttlFor(year), value };
    entry = created;
    cache.set(key, created);
    value.catch(error => {
      if (cache.get(key) !== created) return;
      if (isNotFound(error)) created.ttl = NOT_FOUND_TTL;
      else cache.delete(key);
    });
    while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  }

  const { commitTimes, ...activity } = await entry.value;
  return { stats: computeStats({ ...activity, hours: hoursIn(commitTimes, timeZone) }), personal: Boolean(own) };
}

export async function getStats(...args: Parameters<typeof getStatsView>): Promise<YearStats> {
  return (await getStatsView(...args)).stats;
}
