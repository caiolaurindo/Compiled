import "server-only";

/**
 * Armazenamento compartilhado opcional (Upstash Redis ou Vercel KV, pela API REST).
 * Com várias instâncias, os limites e o cache público passam a valer para todas.
 * Sem configuração, ou se o serviço falhar, quem chama volta para a memória da instância.
 */

const TIMEOUT_MS = 1500;

function config() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export const sharedStoreEnabled = () => config() !== null;

type Command = (string | number)[];

async function pipeline(commands: Command[]): Promise<unknown[]> {
  const store = config();
  if (!store) throw new Error("Armazenamento compartilhado não configurado.");
  const res = await fetch(`${store.url}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${store.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Armazenamento compartilhado respondeu ${res.status}.`);
  const results = (await res.json()) as { result?: unknown; error?: string }[];
  const failed = results.find(item => item.error);
  if (failed) throw new Error(failed.error);
  return results.map(item => item.result);
}

/** Conta uma ocorrência na janela e devolve o total e o tempo que falta, em ms. */
export async function sharedIncrement(key: string, windowMs: number): Promise<{ count: number; ttlMs: number }> {
  const [count, , ttl] = await pipeline([["INCR", key], ["PEXPIRE", key, windowMs, "NX"], ["PTTL", key]]);
  return { count: Number(count), ttlMs: Number(ttl) > 0 ? Number(ttl) : windowMs };
}

export async function sharedGet<T>(key: string): Promise<T | null> {
  const [value] = await pipeline([["GET", key]]);
  return typeof value === "string" ? (JSON.parse(value) as T) : null;
}

export async function sharedSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  await pipeline([["SET", key, JSON.stringify(value), "EX", Math.max(1, Math.round(ttlSeconds))]]);
}
