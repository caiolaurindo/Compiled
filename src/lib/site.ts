/**
 * Endereço público do site, sem barra no fim. Em produção na Vercel, sem NEXT_PUBLIC_SITE_URL,
 * usa o domínio de produção do projeto, para o login nunca redirecionar para localhost.
 */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
}

/** Endereço exibido no card, sem protocolo: compiled.app/usuario */
export function displayUrl(path = ""): string {
  return siteUrl().replace(/^https?:\/\//, "") + path;
}
