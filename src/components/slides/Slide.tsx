import type { ReactNode } from "react";
import type { SlideTheme } from "@/lib/brand";
import type { YearStats } from "@/types/stats";
import s from "./slides.module.css";

export interface SlideProps {
  stats: YearStats;
}

export interface SlideDef {
  id: string;
  theme: SlideTheme;
  /** Nome curto da tela, usado na escolha das telas do vídeo. */
  label: string;
  /** Some da sequência se não houver dado positivo para mostrar. */
  render: (stats: YearStats, ctx: SlideContext) => ReactNode;
  /** Duração em ms antes de avançar sozinho; null = não avança. */
  duration?: number | null;
}

export interface SlideContext {
  /** Login usado nas rotas (pode ser "demo"). */
  routeLogin: string;
  restart: () => void;
  sharePersonality: () => void;
}

const themeClass: Record<SlideTheme, string> = { dark: s.dark, accent: s.accent, neon: s.neon, deep: s.deep };

export function SlideFrame({ theme, className, children, label }: { theme: SlideTheme; className?: string; children: ReactNode; label: string }) {
  return (
    <section className={[s.slide, `slide-theme-${theme}`, themeClass[theme], className].filter(Boolean).join(" ")} aria-label={label}>
      {children}
    </section>
  );
}

/** Barras verticais feitas de células: uma coluna por valor, `rows` células de altura. */
export function barMatrix(values: number[], rows: number, highlight: number | null): number[][] {
  const max = Math.max(...values, 1);
  const heights = values.map(v => (v > 0 ? Math.max(1, Math.round((v / max) * rows)) : 0));
  return Array.from({ length: rows }, (_, r) => heights.map((h, c) => (r >= rows - h ? (c === highlight ? 4 : 2) : 0)));
}
