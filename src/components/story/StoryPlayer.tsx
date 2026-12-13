"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { YearStats } from "@/types/stats";
import { buildSlides, ShareSlide, type SlideContext, type SlideDef } from "@/components/slides";
import s from "./player.module.css";

const DEFAULT_DURATION = 6500;

interface Props {
  stats: YearStats;
  /** Login usado nas rotas da API (pode ser "demo"). */
  routeLogin: string;
  /** Endereço curto mostrado no card, ex.: compiled.app/caio */
  displayUrl: string;
  /** Endereço completo para compartilhar. */
  shareUrl: string;
}

const textColor: Record<SlideDef["theme"], string> = {
  dark: "var(--color-text)",
  deep: "var(--color-text)",
  green: "var(--color-on-accent)",
  neon: "var(--color-on-accent)",
};

export function StoryPlayer({ stats, routeLogin, displayUrl, shareUrl }: Props) {
  const [index, setIndex] = useState(0);
  const [userPaused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const paused = userPaused || hidden;
  const [progress, setProgress] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const progressRef = useRef(0);

  const restart = useCallback(() => { setIndex(0); setProgress(0); progressRef.current = 0; }, []);
  const ctx: SlideContext = useMemo(() => ({ routeLogin, restart }), [routeLogin, restart]);

  const slides = useMemo<SlideDef[]>(
    () => [
      ...buildSlides(stats),
      { id: "share", theme: "dark", duration: null, render: st => <ShareSlide stats={st} ctx={ctx} url={displayUrl} shareUrl={shareUrl} /> },
    ],
    [stats, ctx, displayUrl, shareUrl],
  );
  const slide = slides[index];
  const duration = slide.duration === undefined ? DEFAULT_DURATION : slide.duration;

  const go = useCallback((delta: number) => {
    setIndex(i => Math.max(0, Math.min(slides.length - 1, i + delta)));
    setProgress(0);
    progressRef.current = 0;
  }, [slides.length]);

  // Avanço automático: mede o tempo com requestAnimationFrame para a barra andar lisa.
  useEffect(() => {
    if (duration === null || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      progressRef.current += (now - last) / duration;
      last = now;
      if (progressRef.current >= 1) { go(1); return; }
      setProgress(progressRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, duration, paused, go]);

  // Teclado e aba escondida.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && (e.target as HTMLElement).tagName !== "BUTTON") { e.preventDefault(); setPaused(p => !p); }
    };
    const onVis = () => setHidden(document.hidden);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis); };
  }, [go]);

  // Segurar pausa; soltar retoma. Um toque rápido navega.
  const onDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 220);
  };
  const onUp = (delta: number) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) { held.current = false; setPaused(false); return; }
    go(delta);
  };

  return (
    <main className={s.page}>
      <div className={s.stage} style={{ color: textColor[slide.theme] }}>
        <div key={slide.id} className={s.slideHost}>
          {slide.render(stats, ctx)}
        </div>

        {slide.id !== "share" && (
          <div className={s.nav}>
            <button type="button" className={s.prev} aria-label="Tela anterior" onPointerDown={onDown} onPointerUp={() => onUp(-1)} onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)} />
            <button type="button" className={s.next} aria-label="Próxima tela" onPointerDown={onDown} onPointerUp={() => onUp(1)} onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)} />
          </div>
        )}

        <div className={s.top}>
          <div className={s.bars} aria-hidden>
            {slides.map((sl, i) => (
              <div key={sl.id} className={s.bar}>
                <div className={s.fill} style={{ transform: `scaleX(${i < index ? 1 : i === index ? (duration === null ? 1 : progress) : 0})` }} />
              </div>
            ))}
          </div>
          <div className={`${s.meta} ${paused ? s.paused : ""}`}>
            <span>
              {paused ? "pausado" : `${index + 1} de ${slides.length}`}
            </span>
            <Link href="/" className={s.close} aria-label="Fechar">
              ×
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
