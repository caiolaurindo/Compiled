const ENDPOINT = "https://api.github.com/graphql";

export class GitHubError extends Error {
  constructor(message: string, readonly status: number, readonly kind: "not_found" | "rate_limited" | "unauthorized" | "other" = "other", readonly retryAfter?: number) {
    super(message);
  }
}

function rateLimited(headers: Headers) {
  const retryAfter = Number(headers.get("retry-after"));
  const reset = Number(headers.get("x-ratelimit-reset"));
  const untilReset = headers.get("x-ratelimit-remaining") === "0" ? Math.ceil(reset - Date.now() / 1000) : 0;
  const seconds = Number.isFinite(retryAfter) && retryAfter > 0
    ? Math.ceil(retryAfter)
    : Number.isFinite(untilReset) && untilReset > 0 ? untilReset : 60;
  return new GitHubError("O GitHub atingiu o limite de consultas. Aguarde e tente novamente.", 429, "rate_limited", seconds);
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: { type?: string; message: string }[];
}

/** Faz uma consulta GraphQL e devolve `data`, lançando GitHubError em caso de falha. */
export async function graphql<T>(token: string, query: string, variables: Record<string, unknown>): Promise<T> {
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
    throw rateLimited(res.headers);
  }
  if (res.status === 403) {
    const body = await res.json().catch(() => null);
    if (typeof body?.message === "string" && /rate limit/i.test(body.message)) throw rateLimited(res.headers);
    throw new GitHubError("O GitHub não autorizou esta consulta.", 403, "unauthorized");
  }
  if (!res.ok) throw new GitHubError(`A API respondeu ${res.status}.`, res.status);

  const body = (await res.json()) as GraphQLResponse<T>;
  if (body.errors?.length) {
    if (body.errors.some(error => error.type === "RATE_LIMITED" || /rate limit/i.test(error.message))) throw rateLimited(res.headers);
    const err = body.errors[0];
    if (err.type === "NOT_FOUND") throw new GitHubError("Usuário não encontrado.", 404, "not_found");
    // Erros parciais (ex.: um repositório sem acesso) não derrubam a coleta se ainda houver dados.
    if (!body.data) throw new GitHubError(err.message, 502);
  }
  if (!body.data) throw new GitHubError("Resposta vazia da API.", 502);
  return body.data;
}
