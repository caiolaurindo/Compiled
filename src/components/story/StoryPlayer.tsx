"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { paletteStyle, type PaletteId } from "@/lib/brand";
import type { CardVariant } from "@/lib/card";
import { soundtrackFor } from "@/lib/video";
import type { YearStats } from "@/types/stats";
import { buildSlides, ShareSlide, type SlideContext, type SlideDef } from "@/components/slides";
import { canRenderVideo, SlideVideo } from "@/components/video/SlideVideo";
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
const subscribeToNothing = () => () => {};
const notOnServer = () => false;

interface Props {
  stats: YearStats;
  palette: PaletteId;
  timeZone: string;
  personalCard: boolean;
  initialCard: CardVariant;
  /** Login usado nas rotas da API (pode ser "demo"). */
  routeLogin: string;
  /** Endereço curto mostrado no card, ex.: recompiled.app/caio */
  displayUrl: string;
  /** Endereço completo para compartilhar. */
  shareUrl: string;
}

export function StoryPlayer({ stats, palette, timeZone, personalCard, initialCard, routeLogin, displayUrl, shareUrl }: Props) {
  const storySlides = useMemo(() => buildSlides(stats), [stats]);
  const openShare = initialCard !== "retrospective" && stats.commits > 0;
  const [index, setIndex] = useState(openShare ? storySlides.length : 0);
  const [cardVariant, setCardVariant] = useState<CardVariant>(openShare ? initialCard : "retrospective");
  const [manualPause, setManualPause] = useState<boolean | null>(null);
  const [hidden, setHidden] = useState(false);
  const [holding, setHolding] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, initialMotionPreference);
  const videoSupported = useSyncExternalStore(subscribeToNothing, canRenderVideo, notOnServer);
  const [videoSlide, setVideoSlide] = useState<SlideDef | null>(null);
  const videoButton = useRef<HTMLButtonElement>(null);
  const userPaused = manualPause ?? reducedMotion;
  const paused = userPaused || hidden || holding || !!videoSlide;
  const [progress, setProgress] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const progressRef = useRef(0);

  const sharePersonality = useCallback(() => {
    setCardVariant("personality");
    setIndex(storySlides.length);
    setProgress(0);
    progressRef.current = 0;
  }, [storySlides.length]);

  const restart = useCallback(() => {
    if (audioRef.current?.readyState) audioRef.current.currentTime = 0;
    setCardVariant("retrospective");
    setIndex(0);
    setProgress(0);
    progressRef.current = 0;
  }, []);
  const ctx: SlideContext = useMemo(() => ({ routeLogin, restart, sharePersonality }), [routeLogin, restart, sharePersonality]);

  const slides = useMemo<SlideDef[]>(
    () => [
      ...storySlides,
      {
        id: "share", label: "Compartilhar", theme: "dark", duration: null,
        render: st => (
          <ShareSlide
            stats={st} ctx={ctx} url={displayUrl} shareUrl={shareUrl}
            palette={palette} timeZone={timeZone} personal={personalCard}
            variant={cardVariant} onVariantChange={setCardVariant}
          />
        ),
      },
    ],
    [storySlides, ctx, displayUrl, shareUrl, palette, timeZone, personalCard, cardVariant],
  );
  const slide = slides[index];
  const duration = slide.duration === undefined ? DEFAULT_DURATION : slide.duration;
  const sharing = slide.id === "share";
  const soundOn = audioEnabled && !audioBlocked;
  const soundAction = audioFailed ? "Tentar ligar o som" : soundOn ? "Desligar som" : "Ativar som";
  const pauseAction = userPaused ? "Continuar" : "Pausar";

  const playAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    if (!audio.getAttribute("src")) audio.src = soundtrackFor().src;
    void audio.play().catch((error: unknown) => {
      if ((error instanceof DOMException && error.name === "AbortError") || audioRef.current !== audio) return;
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setAudioBlocked(true);
        return;
      }
      audio.removeAttribute("src");
      audio.load();
      setAudioBlocked(false);
      setAudioEnabled(false);
      setAudioFailed(true);
    });
  }, []);

  function toggleAudio() {
    setAudioFailed(false);
    if (audioBlocked && !paused) {
      playAudio();
      return;
    }
    if (audioEnabled) audioRef.current?.pause();
    else if (!paused && !sharing) playAudio();
    setAudioEnabled(!audioEnabled);
  }

  const togglePause = useCallback(() => {
    if (userPaused && audioEnabled && !hidden && !holding && !sharing) playAudio();
    if (!userPaused) audioRef.current?.pause();
    setManualPause(!userPaused);
  }, [userPaused, audioEnabled, hidden, holding, sharing, playAudio]);

  useEffect(() => {
    if (!audioEnabled || paused || sharing || (manualPause === null && prefersReducedMotion())) audioRef.current?.pause();
    else if (!audioBlocked) playAudio();
  }, [audioEnabled, audioBlocked, paused, sharing, manualPause, playAudio]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => audio?.pause();
  }, []);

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
      if (videoSlide) return;
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && audioEnabled && audioBlocked && !paused && !sharing) playAudio();
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && !e.repeat && duration !== null && !(e.target instanceof Element && e.target.closest("button, a, input, select, textarea, [contenteditable]"))) {
        e.preventDefault();
        togglePause();
      }
    };
    const onVis = () => {
      if (document.hidden) audioRef.current?.pause();
      setHidden(document.hidden);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis); };
  }, [go, duration, togglePause, audioEnabled, audioBlocked, paused, sharing, playAudio, videoSlide]);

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
    if (!held.current || event.detail === 0) {
      if (audioEnabled && audioBlocked && !paused) playAudio();
      go(delta);
    }
    held.current = false;
  };

  return (
    <main className={s.page} style={paletteStyle(palette) as CSSProperties}>
      <audio ref={audioRef} loop preload="none" onPlaying={() => setAudioBlocked(false)} />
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
              {sharing && index > 0 && (
                <button type="button" className={s.control} onClick={() => go(-1)} aria-label="Voltar para a tela anterior" title="Voltar para a tela anterior">
                  <svg className={s.controlIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
              )}
              {!sharing && (
                <button type="button" className={s.control} onClick={toggleAudio} aria-label="Trilha sonora" aria-pressed={soundOn} title={soundAction}>
                  <svg className={s.controlIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {soundOn ? (
                      <>
                        <path d="M3 9h4l5-4v14l-5-4H3z" />
                        <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
                      </>
                    ) : (
                      <path d="m3 3 18 18M9.5 7 12 5v4.5m0 5.5v4l-5-4H3V9h3" />
                    )}
                  </svg>
                </button>
              )}
              {!sharing && videoSupported && (
                <button
                  ref={videoButton}
                  type="button"
                  className={s.control}
                  onClick={() => setVideoSlide(slide)}
                  aria-label="Compartilhar esta tela em vídeo"
                  title="Compartilhar esta tela em vídeo"
                >
                  <svg className={s.controlIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5" />
                    <path d="M8 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2" />
                  </svg>
                </button>
              )}
              <span className="visually-hidden" role="status">
                {audioFailed ? "Não deu para tocar a trilha sonora. Tente ligar o som novamente." : ""}
              </span>
              {duration !== null && (
                <button type="button" className={s.control} onClick={togglePause} aria-label={pauseAction} title={pauseAction}>
                  <svg className={s.controlIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    {userPaused ? (
                      <path d="M8 4.8a1 1 0 0 0-1.5.9v12.6a1 1 0 0 0 1.5.9l10.5-6.3a1 1 0 0 0 0-1.8z" />
                    ) : (
                      <>
                        <rect x="6" y="5" width="4" height="14" rx="1" />
                        <rect x="14" y="5" width="4" height="14" rx="1" />
                      </>
                    )}
                  </svg>
                </button>
              )}
              <Link href="/" className={`${s.control} ${s.close}`} aria-label="Fechar">
                ×
              </Link>
            </div>
          </div>
        </div>

        {videoSlide && (
          <SlideVideo
            stats={stats}
            slide={videoSlide}
            palette={palette}
            routeLogin={routeLogin}
            onClose={() => {
              setVideoSlide(null);
              videoButton.current?.focus();
            }}
          />
        )}
      </div>
    </main>
  );
}
