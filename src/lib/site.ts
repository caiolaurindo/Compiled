/** Endereço oficial do recompiled, impresso nos cards e usado nos links compartilhados. */
export const OFFICIAL_SITE_URL = "https://recompiled-year.vercel.app";

/**
 * Endereço onde este servidor roda, sem barra no fim. Serve ao login com o GitHub e aos
 * redirecionamentos, então em desenvolvimento aponta para o localhost.
 */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Endereço público, sem barra no fim: o que aparece no card e vai no link de compartilhar.
 * Mesmo rodando localmente, quem recebe a imagem precisa ver o site publicado.
 * `PUBLIC_SITE_URL` troca o endereço em outra instalação.
 */
export function publicSiteUrl(): string {
  return (process.env.PUBLIC_SITE_URL || OFFICIAL_SITE_URL).replace(/\/$/, "");
}

/** Endereço exibido no card, sem protocolo: recompiled-year.vercel.app (o card convida a gerar o seu). */
export function displayUrl(path = ""): string {
  return publicSiteUrl().replace(/^https?:\/\//, "") + path;
}
