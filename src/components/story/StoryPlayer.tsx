"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import Link from "next/link";
import { paletteStyle, type PaletteId } from "@/lib/brand";
import type { CardVariant } from "@/lib/card";
import { MEME_BACKGROUND_VOLUME, soundtrackFor } from "@/lib/video";
import { memeFor, type ProfileMeme } from "@/lib/stats/meme";
import type { YearStats } from "@/types/stats";
import { buildSlides, ShareSlide, type SlideContext, type SlideDef } from "@/components/slides";
import { canRenderVideo, SlideVideo } from "@/components/video/SlideVideo";
import { playStoryCue } from "./storyAudio";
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
  initialMeme: ProfileMeme | null;
  /** Login usado nas rotas da API (pode ser "demo"). */
  routeLogin: string;
  /** Endereço curto mostrado no card, ex.: recompiled.app/caio */
  displayUrl: string;
  /** Endereço completo para compartilhar. */
  shareUrl: string;
}

export function StoryPlayer({ stats, palette, timeZone, personalCard, initialCard, initialMeme, routeLogin, displayUrl, shareUrl }: Props) {
  const [meme, setMeme] = useState(initialMeme);
  const storySlides = useMemo(() => buildSlides(stats, meme), [stats, meme]);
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
  const memeAudioRef = useRef<HTMLAudioElement>(null);
  const cueContext = useRef<AudioContext | null>(null);
  const musicGain = useRef<GainNode | null>(null);
  const lastCue = useRef<number | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, initialMotionPreference);
  const videoSupported = useSyncExternalStore(subscribeToNothing, canRenderVideo, notOnServer);
  const [videoSlide, setVideoSlide] = useState<SlideDef | null>(null);
  const videoButton = useRef<HTMLButtonElement>(null);
  const userPaused = manualPause ?? reducedMotion;
  const paused = userPaused || hidden || holding || !!videoSlide;
  const [elapsed, setElapsed] = useState(0);
  const holdTimer = useRef<number | null>(null);
  const held = useRef(false);
  const elapsedRef = useRef(0);

  const sharePersonality = useCallback(() => {
    setCardVariant("personality");
    setIndex(storySlides.length);
    setElapsed(0);
    elapsedRef.current = 0;
  }, [storySlides.length]);

  const restart = useCallback(() => {
    setCardVariant("retrospective");
    setMeme(stats.commits > 0 ? memeFor(stats) : null);
    setIndex(0);
    setElapsed(0);
    elapsedRef.current = 0;
  }, [stats]);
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
  const memeAudio = slide.audio;
  const contentDuration = slide.duration === undefined ? DEFAULT_DURATION : slide.duration;
  const countdownDuration = reducedMotion ? 0 : (slide.countdownSeconds ?? 0) * 1000;
  const duration = contentDuration === null ? null : contentDuration + countdownDuration;
  const countdown = Math.max(0, Math.ceil((countdownDuration - elapsed) / 1000));
  const progress = duration === null ? 1 : Math.min(1, elapsed / duration);
  const sharing = slide.id === "share";
  const soundOn = audioEnabled && !audioBlocked;
  const soundAction = audioFailed ? "Tentar ligar o som" : soundOn ? "Desligar som" : "Ativar som";
  const pauseAction = userPaused ? "Continuar" : "Pausar";

  const setMusicVolume = useCallback((volume: number) => {
    if (musicGain.current) {
      musicGain.current.gain.value = volume;
      return;
    }
    const music = audioRef.current;
    if (!music) return;
    music.volume = volume;
    const context = cueContext.current;
    if (Math.abs(music.volume - volume) < 0.001 || context?.state !== "running") return;

    // Alguns navegadores móveis reservam o volume do elemento para o dispositivo.
    try {
      const gain = context.createGain();
      gain.gain.value = volume;
      context.createMediaElementSource(music).connect(gain).connect(context.destination);
      musicGain.current = gain;
    } catch {
      // A trilha mantém o volume escolhido no dispositivo.
    }
  }, []);

  const prepareCues = useCallback(() => {
    if (typeof AudioContext === "undefined") return;
    try {
      const context = cueContext.current ??= new AudioContext();
      if (context.state !== "running") void context.resume().catch(() => {});
    } catch {
      // A trilha continua disponível se o navegador não oferecer Web Audio.
    }
  }, []);

  const playAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !audio.paused) return;
    if (navigator.userActivation?.isActive) prepareCues();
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
  }, [prepareCues]);

  function toggleAudio() {
    setAudioFailed(false);
    if (audioBlocked) {
      playAudio();
      return;
    }
    if (audioEnabled) {
      audioRef.current?.pause();
      memeAudioRef.current?.pause();
    }
    else if (!hidden) playAudio();
    setAudioEnabled(!audioEnabled);
  }

  function replayMeme() {
    const audio = memeAudioRef.current;
    if (!audio || hidden) return;
    setAudioEnabled(true);
    elapsedRef.current = 0;
    setElapsed(0);
    playAudio();
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  }

  const togglePause = useCallback(() => {
    // Pausar o story não para a trilha: ela segue em loop até a pessoa desligar o som.
    if (userPaused && audioEnabled && !hidden) playAudio();
    setManualPause(!userPaused);
  }, [userPaused, audioEnabled, hidden, playAudio]);

  // A trilha toca em loop o story inteiro, inclusive na tela final. Só para quando a pessoa
  // desliga o som ou sai da aba (e volta sozinha quando ela retorna).
  useEffect(() => {
    if (!audioEnabled || hidden || (manualPause === null && prefersReducedMotion())) audioRef.current?.pause();
    else if (!audioBlocked) playAudio();
  }, [audioEnabled, audioBlocked, hidden, manualPause, playAudio]);

  useEffect(() => {
    const clip = memeAudioRef.current;
    if (!memeAudio || !clip) return;
    setMusicVolume(MEME_BACKGROUND_VOLUME);
    return () => {
      clip.pause();
      setMusicVolume(1);
    };
  }, [memeAudio, setMusicVolume]);

  useEffect(() => {
    const audio = memeAudioRef.current;
    if (!memeAudio || !audio || paused || !soundOn || audio.ended) return;
    void audio.play().catch(() => {
      // O botão da tela permite iniciar manualmente se o navegador bloquear a reprodução.
    });
    return () => audio.pause();
  }, [memeAudio, paused, soundOn]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
      const context = cueContext.current;
      cueContext.current = null;
      musicGain.current = null;
      if (context) void context.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const current = countdownDuration > 0 ? countdown : null;
    const previous = lastCue.current;
    lastCue.current = current;
    const context = cueContext.current;
    if (
      current === null || current === previous || (current === 0 && previous === null) ||
      paused || !soundOn || audioRef.current?.paused !== false || !context
    ) return;
    return playStoryCue(context, current === 0);
  }, [countdown, countdownDuration, paused, soundOn]);

  const go = useCallback((delta: number) => {
    setIndex(i => Math.max(0, Math.min(slides.length - 1, i + delta)));
    setElapsed(0);
    elapsedRef.current = 0;
  }, [slides.length]);

  // Avanço automático: mede o tempo com requestAnimationFrame para a barra andar lisa.
  useEffect(() => {
    if (duration === null || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const frameTime = Math.max(now, last);
      elapsedRef.current += frameTime - last;
      last = frameTime;
      if (elapsedRef.current >= duration) { go(1); return; }
      setElapsed(elapsedRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index, duration, paused, go]);

  // Teclado e aba escondida.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (videoSlide) return;
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && audioEnabled && audioBlocked) playAudio();
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && !e.repeat && duration !== null && !(e.target instanceof Element && e.target.closest("button, a, input, select, textarea, [contenteditable]"))) {
        e.preventDefault();
        togglePause();
      }
    };
    const onVis = () => {
      if (document.hidden) {
        audioRef.current?.pause();
        memeAudioRef.current?.pause();
      }
      setHidden(document.hidden);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("visibilitychange", onVis); };
  }, [go, duration, togglePause, audioEnabled, audioBlocked, playAudio, videoSlide]);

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
      if (audioEnabled && audioBlocked) playAudio();
      go(delta);
    }
    held.current = false;
  };
  const slideContext = memeAudio ? { ...ctx, playMeme: replayMeme }
    : countdown > 0 ? { ...ctx, countdown: { seconds: countdown, paused } } : ctx;

  return (
    <main className={s.page} style={paletteStyle(palette) as CSSProperties}>
      <audio ref={audioRef} loop preload="none" onPlaying={() => {
        setAudioBlocked(false);
        prepareCues();
        if (memeAudio) setMusicVolume(MEME_BACKGROUND_VOLUME);
      }} />
      {memeAudio && <audio key={memeAudio} ref={memeAudioRef} src={memeAudio} preload="auto" />}
      <div className={`${s.stage} slide-theme-${slide.theme}`}>
        <div key={slide.id} className={sharing ? s.slideHost : `${s.slideHost} ${s.slideHostNav}`}>
          {slide.render(stats, slideContext)}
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
                <div className={s.fill} style={{ transform: `scaleX(${i < index ? 1 : i === index ? progress : 0})` }} />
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
              <button type="button" className={s.control} onClick={toggleAudio} aria-label="Som do story" aria-pressed={soundOn} title={soundAction}>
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
