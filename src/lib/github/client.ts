const ENDPOINT = "https://api.github.com/graphql";

export class GitHubError extends Error {
  constructor(message: string, readonly status: number, readonly kind: "not_found" | "rate_limited" | "unauthorized" | "other" = "other") {
    super(message);
  }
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
      "User-Agent": "compiled-app",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (res.status === 401) throw new GitHubError("Token inválido ou expirado.", 401, "unauthorized");
  if (res.status === 403 || res.status === 429) throw new GitHubError("Limite de requisições da API atingido. Tente de novo em alguns minutos.", res.status, "rate_limited");
  if (!res.ok) throw new GitHubError(`A API respondeu ${res.status}.`, res.status);

  const body = (await res.json()) as GraphQLResponse<T>;
  if (body.errors?.length) {
    const err = body.errors[0];
    if (err.type === "NOT_FOUND") throw new GitHubError("Usuário não encontrado.", 404, "not_found");
    if (err.type === "RATE_LIMITED") throw new GitHubError("Limite de requisições da API atingido.", 429, "rate_limited");
    // Erros parciais (ex.: um repositório sem acesso) não derrubam a coleta se ainda houver dados.
    if (!body.data) throw new GitHubError(err.message, 502);
  }
  if (!body.data) throw new GitHubError("Resposta vazia da API.", 502);
  return body.data;
}
