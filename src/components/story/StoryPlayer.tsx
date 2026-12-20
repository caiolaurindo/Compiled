"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { paletteStyle, type PaletteId } from "@/lib/brand";
import type { YearStats } from "@/types/stats";
import { buildSlides, ShareSlide, type SlideContext, type SlideDef } from "@/components/slides";
import s from "./player.module.css";

const DEFAULT_DURATION = 6500;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const initialMotionPreference = () => false;

interface Props {
  stats: YearStats;
  palette: PaletteId;
  timeZone: string;
  personalCard: boolean;
  /** Login usado nas rotas da API (pode ser "demo"). */
  routeLogin: string;
  /** Endereço curto mostrado no card, ex.: compiled.app/caio */
  displayUrl: string;
  /** Endereço completo para compartilhar. */
  shareUrl: string;
}

export function StoryPlayer({ stats, palette, timeZone, personalCard, routeLogin, displayUrl, shareUrl }: Props) {
  const [index, setIndex] = useState(0);
  const [manualPause, setManualPause] = useState<boolean | null>(null);
  const [hidden, setHidden] = useState(false);
  const [holding, setHolding] = useState(false);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, initialMotionPreference);
  const userPaused = manualPause ?? reducedMotion;
  const paused = userPaused || hidden || holding;
  const [progress, setProgress] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const progressRef = useRef(0);

  const restart = useCallback(() => { setIndex(0); setProgress(0); progressRef.current = 0; }, []);
  const ctx: SlideContext = useMemo(() => ({ routeLogin, restart }), [routeLogin, restart]);

  const slides = useMemo<SlideDef[]>(
    () => [
      ...buildSlides(stats),
      {
        id: "share", theme: "dark", duration: null,
        render: st => <ShareSlide stats={st} ctx={ctx} url={displayUrl} shareUrl={shareUrl} palette={palette} timeZone={timeZone} personal={personalCard} />,
      },
    ],
    [stats, ctx, displayUrl, shareUrl, palette, timeZone, personalCard],
  );
  const slide = slides[index];
  const duration = slide.duration === undefined ? DEFAULT_DURATION : slide.duration;
  const togglePause = useCallback(
    () => setManualPause(value => !(value ?? reducedMotion)),
    [reducedMotion],
  );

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
      else if (e.key === " " && !e.repeat && duration !== null && !(e.target instanceof Element && e.target.closest("button, a, input, select, textarea, [contenteditable]"))) {
        e.preventDefault();
        togglePause();
      }
    };
    const onVis = () => setHidden(document.hidden);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis); };
  }, [go, duration, togglePause]);

  // Segurar pausa; soltar retoma. Um toque rápido navega.
  useEffect(() => () => { if (holdTimer.current !== null) clearTimeout(holdTimer.current); }, []);

  const onDown = () => {
    held.current = false;
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      held.current = true;
      setHolding(true);
    }, 220);
  };
  const stopHolding = () => {
    if (holdTimer.current !== null) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    setHolding(false);
  };
  const onNavClick = (event: MouseEvent, delta: number) => {
    if (!held.current || event.detail === 0) go(delta);
    held.current = false;
  };

  return (
    <main className={s.page} style={paletteStyle(palette) as CSSProperties}>
      <div className={`${s.stage} slide-theme-${slide.theme}`}>
        <div key={slide.id} className={s.slideHost}>
          {slide.render(stats, ctx)}
        </div>

        {slide.id !== "share" && (
          <div className={s.nav}>
            <button
              type="button"
              className={s.prev}
              aria-label="Tela anterior"
              onClick={e => onNavClick(e, -1)}
              onPointerDown={onDown}
              onPointerUp={stopHolding}
              onPointerLeave={stopHolding}
              onPointerCancel={stopHolding}
            />
            <button
              type="button"
              className={s.next}
              aria-label="Próxima tela"
              onClick={e => onNavClick(e, 1)}
              onPointerDown={onDown}
              onPointerUp={stopHolding}
              onPointerLeave={stopHolding}
              onPointerCancel={stopHolding}
            />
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
          <div className={s.meta}>
            <span>
              {index + 1} de {slides.length}
            </span>
            <div className={s.controls}>
              {duration !== null && (
                <button type="button" className={s.control} onClick={togglePause}>
                  {userPaused ? "Continuar" : "Pausar"}
                </button>
              )}
              <Link href="/" className={`${s.control} ${s.close}`} aria-label="Fechar">
                ×
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
