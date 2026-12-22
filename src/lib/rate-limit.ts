import "server-only";
import { isIP } from "node:net";

const MINUTE = 60_000;
const limits = {
  collection: { window: 10 * MINUTE, total: 120, perClient: 24 },
  stats: { window: MINUTE, total: 240, perClient: 60 },
  card: { window: MINUTE, total: 120, perClient: 24 },
  login: { window: MINUTE, total: 120, perClient: 8 },
  oauth: { window: 10 * MINUTE, total: 150, perClient: 12 },
} as const;

const buckets = new Map<string, { count: number; endsAt: number }>();
let cleanupAt = 0;

export class RateLimitError extends Error {
  constructor(readonly retryAfter: number) {
    super("Muitas solicitações agora. Aguarde um pouco e tente novamente.");
  }
}

export function enforceRateLimit(action: keyof typeof limits, headers?: Headers) {
  const now = Date.now();
  if (now >= cleanupAt) {
    for (const [key, bucket] of buckets) if (bucket.endsAt <= now) buckets.delete(key);
    cleanupAt = now + MINUTE;
  }

  const policy = limits[action];
  const ip = process.env.VERCEL === "1" ? headers?.get("x-vercel-forwarded-for") : null;
  const rules: { key: string; max: number }[] = [{ key: action, max: policy.total }];
  if ("perClient" in policy && ip && isIP(ip)) {
    rules.push({ key: `${action}:${ip}`, max: policy.perClient });
  }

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
