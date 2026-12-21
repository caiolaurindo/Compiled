import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Política de conteúdo: só recursos do próprio site.
 * - blob:/data: em imagens, mídia e workers: geração do vídeo no navegador (quadros, prévia e mediabunny).
 * - 'unsafe-inline' em scripts: o Next injeta scripts inline sem nonce nas páginas.
 * - Em desenvolvimento, 'unsafe-eval' e WebSocket para o React e o hot reload.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // As fontes do card são lidas do disco na geração da imagem.
  outputFileTracingIncludes: {
    "/api/card/[user]": ["./node_modules/@fontsource/space-grotesk/files/*.woff", "./node_modules/@fontsource/jetbrains-mono/files/*.woff"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
