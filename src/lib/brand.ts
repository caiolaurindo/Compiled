/**
 * Compiled — tokens da marca para uso em TypeScript (SVG, canvas, geração de imagens).
 * Mantenha em sincronia com src/styles/tokens.css.
 */

export const levels = [
  "#161b22", // 0 — sem atividade
  "#0e4429", // 1
  "#006d32", // 2
  "#26a641", // 3
  "#39d353", // 4 — máximo
] as const;

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export const colors = {
  bg: "#0d1117",
  surface: "#161b22",
  surfaceRaised: "#1c2128",
  border: "#30363d",
  text: "#e6edf3",
  textMuted: "#8b949e",
  textSubtle: "#6e7681",
  accent: levels[4],
  accentStrong: levels[3],
  onAccent: "#04260f",
  onAccentMuted: "#0e4429",
} as const;

export const fonts = {
  display: '"Space Grotesk", "Inter", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Fira Code", Consolas, monospace',
} as const;

export type SlideTheme = "dark" | "green" | "neon" | "deep";

/** Símbolo da marca (variação "o ano compilando"). "." = célula vazia. */
export const logoPattern = [
  "..21111",
  ".221111",
  "32.....",
  "33.....",
  "43.....",
  ".344444",
  "..44444",
] as const;

export const brand = {
  name: "Compiled",
  tagline: "Your year, compiled.",
} as const;
