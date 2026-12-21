/** Endereço público do site, sem barra no fim. */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Endereço exibido no card, sem protocolo: recompiled.app/usuario */
export function displayUrl(path = ""): string {
  return siteUrl().replace(/^https?:\/\//, "") + path;
}
