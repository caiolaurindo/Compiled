import type { ReactNode } from "react";
import type { SlideTheme } from "@/lib/brand";
import type { YearStats } from "@/types/stats";
import { Backdrop } from "./Backdrops";
import s from "./slides.module.css";

export interface SlideProps {
  stats: YearStats;
}

export interface SlideDef {
  id: string;
  theme: SlideTheme;
  /** Nome curto da tela na prévia da imagem. */
  label: string;
  /** Some da sequência se não houver dado positivo para mostrar. */
  render: (stats: YearStats, ctx: SlideContext) => ReactNode;
  /** Duração em ms antes de avançar sozinho; null = não avança. */
  duration?: number | null;
  /** Segundos de contagem no player antes de exibir o conteúdo. */
  countdownSeconds?: number;
  /** Áudio que toca com a trilha de fundo reduzida. */
  audio?: string;
}

export interface SlideContext {
  /** Login usado nas rotas (pode ser "demo"). */
  routeLogin: string;
  restart: () => void;
  sharePersonality: () => void;
  countdown?: { seconds: number; paused: boolean };
  playMeme?: () => void;
  still?: boolean;
}

const themeClass: Record<SlideTheme, string> = { dark: s.dark, accent: s.accent, neon: s.neon, deep: s.deep };

interface FrameProps {
  theme: SlideTheme;
  className?: string;
  children: ReactNode;
  label: string;
  /** Fundo da tela (ver Backdrops.tsx). Toda tela ganha o granulado. */
  backdrop?: ReactNode;
  /** Textura de tinta atrás do efeito. Só em telas em que não atrapalha a leitura. */
  texture?: boolean;
}

export function SlideFrame({ theme, className, children, label, backdrop, texture }: FrameProps) {
  return (
    <section className={[s.slide, `slide-theme-${theme}`, themeClass[theme], className].filter(Boolean).join(" ")} aria-label={label} data-slide-frame="">
      <Backdrop texture={texture}>{backdrop}</Backdrop>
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
