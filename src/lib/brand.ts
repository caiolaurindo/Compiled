/**
 * recompiled — tokens da marca para uso em TypeScript (SVG, canvas, geração de imagens).
 * Mantenha em sincronia com src/styles/tokens.css.
 */

const emptyLevel = "#161b22";

export const palettes = {
  green: {
    label: "Verde",
    levels: [emptyLevel, "#0e4429", "#006d32", "#26a641", "#39d353"],
    personalityLevels: [emptyLevel, "#19613a", "#168b49", "#36d76b", "#beffd0"],
    onAccent: "#04260f",
    onAccentMuted: "#092b19",
    onDeepMuted: "#9be9a8",
  },
  pink: {
    label: "Rosa",
    levels: [emptyLevel, "#582341", "#963562", "#e96ba8", "#ff94c6"],
    personalityLevels: [emptyLevel, "#74344f", "#a9436e", "#ef76ac", "#ffd5e9"],
    onAccent: "#350e25",
    onAccentMuted: "#4d1936",
    onDeepMuted: "#ffbfdc",
  },
  blue: {
    label: "Azul",
    levels: [emptyLevel, "#153d69", "#235eaa", "#559bf5", "#80bfff"],
    personalityLevels: [emptyLevel, "#245384", "#2c77bd", "#62b2ff", "#d1eeff"],
    onAccent: "#092340",
    onAccentMuted: "#142f4f",
    onDeepMuted: "#bbdcff",
  },
  orange: {
    label: "Laranja",
    levels: [emptyLevel, "#5c2c16", "#9e4c22", "#e98442", "#ffae6a"],
    personalityLevels: [emptyLevel, "#793c22", "#b25c2a", "#ff9a54", "#ffe0b8"],
    onAccent: "#371606",
    onAccentMuted: "#4e2813",
    onDeepMuted: "#ffd1a8",
  },
} as const;

export type PaletteId = keyof typeof palettes;
export const defaultPalette: PaletteId = "green";
export const paletteIds = Object.keys(palettes) as PaletteId[];

export function parsePalette(value: string | null | undefined): PaletteId {
  return value && Object.hasOwn(palettes, value) ? (value as PaletteId) : defaultPalette;
}

export function paletteStyle(id: PaletteId) {
  const { levels: [empty, low, medium, high, peak], personalityLevels: [, shade, midtone, base, highlight], onAccent, onAccentMuted, onDeepMuted } = palettes[id];
  return {
    "--level-0": empty,
    "--level-1": low,
    "--level-2": medium,
    "--level-3": high,
    "--level-4": peak,
    "--personality-1": shade,
    "--personality-2": midtone,
    "--personality-3": base,
    "--personality-4": highlight,
    "--personality-glow": `${highlight}44`,
    "--color-on-accent": onAccent,
    "--color-on-accent-muted": onAccentMuted,
    "--color-on-deep-muted": onDeepMuted,
  };
}

export const levels = palettes.green.levels;

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export const colors = {
  bg: "#0d1117",
  surface: emptyLevel,
  surfaceRaised: "#1c2128",
  border: "#30363d",
  text: "#e6edf3",
  textMuted: "#8b949e",
  textSubtle: "#6e7681",
  accent: levels[4],
  accentStrong: levels[3],
  onAccent: palettes.green.onAccent,
  onAccentMuted: palettes.green.onAccentMuted,
} as const;

export const fonts = {
  display: '"Space Grotesk", "Inter", "Segoe UI", system-ui, sans-serif',
  mono: '"JetBrains Mono", "Fira Code", Consolas, monospace',
  brand: '"Unbounded", "Space Grotesk", system-ui, sans-serif',
} as const;

export type SlideTheme = "dark" | "accent" | "neon" | "deep";

/** Símbolo da marca: "re" em quadradinhos com sombra. "." = célula vazia. Mantenha igual ao de scripts/generate-brand.mjs. */
export const logoPattern = [
  "44.44..444..",
  "44444144144.",
  "444111441441",
  "4411..444441",
  "441...441111",
  "441...441...",
  "441....4444.",
  ".11.....1111",
] as const;

export const brand = {
  name: "recompiled",
  tagline: "Your year, recompiled.",
} as const;
