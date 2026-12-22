import { createHash } from "node:crypto";

const ENDPOINT = "https://api.github.com/graphql";
const MAX_IN_FLIGHT = 48;
const blockedUntil = new Map<string, number>();
let inFlight = 0;

export class GitHubError extends Error {
  constructor(message: string, readonly status: number, readonly kind: "not_found" | "rate_limited" | "unauthorized" | "other" = "other", readonly retryAfter?: number) {
    super(message);
  }
}

function rateLimited(seconds: number) {
  return new GitHubError("O GitHub atingiu o limite de consultas. Aguarde e tente novamente.", 429, "rate_limited", seconds);
}

function remainingSeconds(value: number) {
  return Number.isFinite(value) ? Math.max(0, Math.ceil(value)) : 0;
}

function resetDelay(headers: Headers) {
  if (headers.get("x-ratelimit-remaining") !== "0") return 0;
  return remainingSeconds(Number(headers.get("x-ratelimit-reset")) - Date.now() / 1000);
}

function rememberCooldown(key: string, seconds: number) {
  const now = Date.now();
  for (const [identity, end] of blockedUntil) {
    if (end <= now) blockedUntil.delete(identity);
  }
  const end = Math.max(blockedUntil.get(key) ?? 0, now + seconds * 1000);
  blockedUntil.set(key, end);
  return rateLimited(Math.ceil((end - now) / 1000));
}

function cooldownFromResponse(key: string, headers: Headers) {
  const retryAfter = remainingSeconds(Number(headers.get("retry-after")));
  return rememberCooldown(key, Math.max(retryAfter, resetDelay(headers)) || 60);
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: { type?: string; message: string }[];
}

/** Faz uma consulta GraphQL e devolve `data`, lançando GitHubError em caso de falha. */
export async function graphql<T>(token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const key = createHash("sha256").update(token).digest("hex");
  const wait = remainingSeconds(((blockedUntil.get(key) ?? 0) - Date.now()) / 1000);
  if (wait) throw rateLimited(wait);
  if (inFlight >= MAX_IN_FLIGHT) throw new GitHubError("Muitas consultas ao GitHub agora. Aguarde um pouco e tente novamente.", 429, "rate_limited", 5);

  inFlight++;
  try {
    return await sendQuery<T>(token, key, query, variables);
  } finally {
    inFlight--;
  }
}

async function sendQuery<T>(token: string, key: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "recompiled-app",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (res.status === 401) throw new GitHubError("Token inválido ou expirado.", 401, "unauthorized");
  if (res.status === 429 || (res.status === 403 && (res.headers.get("retry-after") || res.headers.get("x-ratelimit-remaining") === "0"))) {
    throw cooldownFromResponse(key, res.headers);
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => null);
    if (typeof body?.message === "string" && /rate limit/i.test(body.message)) throw cooldownFromResponse(key, res.headers);
    throw new GitHubError("O GitHub não autorizou esta consulta.", 403, "unauthorized");
  }
  if (!res.ok) throw new GitHubError(`A API respondeu ${res.status}.`, res.status);

  const untilReset = resetDelay(res.headers);
  if (untilReset) rememberCooldown(key, untilReset);
  const body = (await res.json()) as GraphQLResponse<T>;
  if (body.errors?.length) {
    if (body.errors.some(error => error.type === "RATE_LIMITED" || /rate limit/i.test(error.message))) throw cooldownFromResponse(key, res.headers);
    const err = body.errors[0];
    if (err.type === "NOT_FOUND") throw new GitHubError("Usuário não encontrado.", 404, "not_found");
    // Erros parciais (ex.: um repositório sem acesso) não derrubam a coleta se ainda houver dados.
    if (!body.data) throw new GitHubError(err.message, 502);
  }
  if (!body.data) throw new GitHubError("Resposta vazia da API.", 502);
  return body.data;
}
