import "server-only";
import { isIP } from "node:net";
import { sharedIncrement, sharedStoreEnabled } from "@/lib/shared-store";

const MINUTE = 60_000;

/**
 * `total` protege o servidor e o token do GitHub como um todo; `perClient`
 * impede que um único IP consuma esse total sozinho.
 */
const limits = {
  /** Coletas novas com o token do servidor (perfis públicos). */
  collection: { window: 10 * MINUTE, total: 120, perClient: 12 },
  /** Coletas novas com o token de quem entrou: o limite do GitHub é da própria pessoa. */
  "collection-self": { window: 10 * MINUTE, total: 600, perClient: 12 },
  stats: { window: MINUTE, total: 240, perClient: 60 },
  card: { window: MINUTE, total: 120, perClient: 24 },
} as const;

export type RateLimitAction = keyof typeof limits;

const buckets = new Map<string, { count: number; endsAt: number }>();
let cleanupAt = 0;

export class RateLimitError extends Error {
  constructor(readonly retryAfter: number) {
    super("Muitas solicitações agora. Aguarde um pouco e tente novamente.");
  }
}

/**
 * IP de quem fez a requisição. Só confia em cabeçalhos definidos pela plataforma:
 * na Vercel, `x-vercel-forwarded-for`; em outro provedor, o nome em CLIENT_IP_HEADER
 * (ex.: `cf-connecting-ip` na Cloudflare). Sem isso, vale só o limite total.
 */
export function clientIp(headers?: Headers | null): string | null {
  const name = process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : process.env.CLIENT_IP_HEADER?.trim().toLowerCase();
  if (!name || !headers) return null;
  const ip = headers.get(name)?.split(",")[0]?.trim();
  return ip && isIP(ip) ? ip : null;
}

function rulesFor(action: RateLimitAction, headers?: Headers | null) {
  const policy = limits[action];
  const rules: { key: string; max: number }[] = [{ key: action, max: policy.total }];
  const ip = clientIp(headers);
  if (ip) rules.push({ key: `${action}:${ip}`, max: policy.perClient });
  return { policy, rules };
}

function enforceInMemory(action: RateLimitAction, headers?: Headers | null) {
  const now = Date.now();
  if (now >= cleanupAt) {
    for (const [key, bucket] of buckets) if (bucket.endsAt <= now) buckets.delete(key);
    cleanupAt = now + MINUTE;
  }
  const { policy, rules } = rulesFor(action, headers);
  const active = rules.map(({ key, max }) => {
    const stored = buckets.get(key);
    const bucket = stored && stored.endsAt > now ? stored : { count: 0, endsAt: now + policy.window };
    if (bucket.count >= max) throw new RateLimitError(Math.ceil((bucket.endsAt - now) / 1000));
    return { key, bucket };
  });
  for (const { key, bucket } of active) {
    bucket.count++;
    buckets.set(key, bucket);
  }
}

export async function enforceRateLimit(action: RateLimitAction, headers?: Headers | null): Promise<void> {
  if (!sharedStoreEnabled()) return enforceInMemory(action, headers);
  const { policy, rules } = rulesFor(action, headers);
  let counts;
  try {
    counts = await Promise.all(rules.map(async rule => ({ rule, ...(await sharedIncrement(`compiled:rl:${rule.key}`, policy.window)) })));
  } catch (error) {
    // Se o armazenamento compartilhado cair, a instância continua protegida pela memória.
    console.error("Limite compartilhado indisponível:", error);
    return enforceInMemory(action, headers);
  }
  const over = counts.find(({ rule, count }) => count > rule.max);
  if (over) throw new RateLimitError(Math.ceil(over.ttlMs / 1000));
}
