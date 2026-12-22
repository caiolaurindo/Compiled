"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal, flushSync } from "react-dom";
import type { Context as CaptureContext } from "modern-screenshot";
import type { Output } from "mediabunny";
import { paletteStyle, type PaletteId } from "@/lib/brand";
import {
  barRects, loopWithFade, planSeconds, soundtrackFor, VIDEO_FPS, VIDEO_SCALE, VIDEO_SIZE, VIDEO_STAGE,
  MEME_BACKGROUND_VOLUME, videoFilename, videoPlan, type BarRect,
} from "@/lib/video";
import type { YearStats } from "@/types/stats";
import type { SlideContext, SlideDef } from "@/components/slides/Slide";
import { COUNTER_DURATION } from "@/components/slides/CommitCounter";
import player from "@/components/story/player.module.css";
import { MotionClock } from "./clock";
import s from "./video.module.css";

interface Props {
  stats: YearStats;
  slide: SlideDef;
  palette: PaletteId;
  routeLogin: string;
  onClose: () => void;
}

type Phase =
  | { kind: "rendering"; percent: number }
  | { kind: "done"; file: File; url: string; withAudio: boolean }
  | { kind: "error"; message: string };

class ExportError extends Error {}
class Aborted extends Error {}

/** Após a entrada do fundo, reaproveita cada captura por dois quadros do MP4. */
const BACKDROP_FRAME_STEP = 2;

/** O navegador suporta gerar o vídeo (WebCodecs e decodificação da trilha). */
export const canRenderVideo = () => typeof VideoEncoder !== "undefined" && typeof OfflineAudioContext !== "undefined";

/** Espera o navegador aplicar os estilos; o timeout evita travar com a aba em segundo plano. */
const nextFrame = () =>
  new Promise<void>(resolve => {
    requestAnimationFrame(() => resolve());
    setTimeout(resolve, 100);
  });

/** Os clones do quadro não animam sozinhos: o estado de cada instante já vem copiado. */
function freezeClone(node: Node) {
  if (!(node instanceof HTMLElement)) return;
  node.style.setProperty("animation", "none");
  node.style.setProperty("transition", "none");
  if (node.tagName === "BUTTON") node.style.setProperty("visibility", "hidden");
}

/**
 * Camada do conteúdo: sem o fundo animado e sem a cor de fundo, para ser desenhada por cima
 * da camada do fundo. Assim o conteúdo, que para depois de entrar, é capturado uma vez só.
 */
function freezeContent(node: Node) {
  freezeClone(node);
  if (!(node instanceof HTMLElement)) return;
  if (node.hasAttribute("data-backdrop")) node.style.setProperty("display", "none");
  if (node.hasAttribute("data-slide-frame") || node.classList.contains(player.stage)) node.style.setProperty("background", "transparent");
}

function drawBars(draw: CanvasRenderingContext2D, bars: BarRect[], current: number, progress: number, color: string) {
  const radius = 2 * VIDEO_SCALE;
  draw.save();
  draw.fillStyle = color;
  bars.forEach((bar, i) => {
    draw.beginPath();
    draw.roundRect(bar.x, bar.y, bar.width, bar.height, radius);
    draw.globalAlpha = 0.28;
    draw.fill();
    const filled = i < current ? 1 : i === current ? progress : 0;
    if (filled > 0) {
      draw.save();
      draw.clip();
      draw.globalAlpha = 1;
      draw.fillRect(bar.x, bar.y, bar.width * filled, bar.height);
      draw.restore();
    }
  });
  draw.restore();
}

async function decodeAudio(context: OfflineAudioContext, src: string, signal: AbortSignal): Promise<AudioBuffer> {
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`áudio: ${response.status}`);
  return context.decodeAudioData(await response.arrayBuffer());
}

/** A trilha termina com fade. O meme toca uma vez sobre a trilha reduzida. */
async function loadSoundtrack(seconds: number, memeAudio: string | undefined, signal: AbortSignal): Promise<AudioBuffer | null> {
  const track = soundtrackFor();
  const context = new OfflineAudioContext(2, 1, 48000);
  const [music, meme] = await Promise.all([
    decodeAudio(context, track.src, signal).catch(() => null),
    memeAudio ? decodeAudio(context, memeAudio, signal).catch(() => null) : null,
  ]);
  if (!music && !meme) return null;

  const sampleRate = context.sampleRate;
  const length = Math.max(1, Math.round(seconds * sampleRate));
  const channels = Math.max(music?.numberOfChannels ?? 0, meme?.numberOfChannels ?? 0);
  const out = new AudioBuffer({ length, numberOfChannels: channels, sampleRate });
  for (let channel = 0; channel < channels; channel++) {
    const samples = music
      ? loopWithFade(music.getChannelData(channel % music.numberOfChannels), length, sampleRate, undefined, track.videoStart)
      : new Float32Array(length);
    if (meme) {
      const clip = meme.getChannelData(channel % meme.numberOfChannels);
      for (let i = 0; i < length; i++) samples[i] = samples[i] * MEME_BACKGROUND_VOLUME + (clip[i] ?? 0);
    }
    out.copyToChannel(samples, channel);
  }
  return out;
}

function animationTiming(animations: Animation[]) {
  const ends = animations.map(animation => Number(animation.effect?.getComputedTiming().endTime ?? 0));
  return {
    end: Math.max(0, ...ends.filter(Number.isFinite)),
    loops: ends.includes(Infinity),
  };
}

/** Gera o vídeo de uma tela dos stories no navegador e oferece compartilhar ou baixar. */
export function SlideVideo({ stats, slide, palette, routeLogin, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>({ kind: "rendering", percent: 0 });
  const [attempt, setAttempt] = useState(0);
  const [stageSlide, setStageSlide] = useState<SlideDef | null>(null);
  const [clock, setClock] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLButtonElement>(null);

  const renderCtx = useMemo<SlideContext>(() => ({ routeLogin, restart: () => {}, sharePersonality: () => {} }), [routeLogin]);
  const content = useMemo(() => stageSlide?.render(stats, renderCtx), [stageSlide, stats, renderCtx]);

  const doneUrl = phase.kind === "done" ? phase.url : null;
  useEffect(() => () => { if (doneUrl) URL.revokeObjectURL(doneUrl); }, [doneUrl]);
  useEffect(() => { if (doneUrl) shareRef.current?.focus(); }, [doneUrl]);

  useEffect(() => {
    const abort = new AbortController();
    const check = () => { if (abort.signal.aborted) throw new Aborted(); };
    let capture: CaptureContext | null = null;
    let backdropCapture: CaptureContext | null = null;
    let output: Output | null = null;
    let destroyCapture: ((context: CaptureContext) => void) | null = null;

    (async () => {
      setPhase({ kind: "rendering", percent: 0 });
      const plan = videoPlan([slide], new Set([slide.id]));
      const seconds = planSeconds(plan);
      const [mb, shot] = await Promise.all([import("mediabunny"), import("modern-screenshot")]);
      check();
      destroyCapture = shot.destroyContext;
      const { width, height } = VIDEO_SIZE;
      const videoCodec = await mb.getFirstEncodableVideoCodec(["avc", "hevc", "vp9", "av1"], { width, height, frameRate: VIDEO_FPS });
      if (!videoCodec) throw new ExportError("Este navegador não consegue gerar vídeo. Tente no Chrome, no Edge ou no Safari atualizados.");

      const music = await loadSoundtrack(seconds, slide.audio, abort.signal).catch(() => null);
      check();
      const audioCodec = music
        ? await mb.getFirstEncodableAudioCodec(["aac", "opus"], { numberOfChannels: music.numberOfChannels, sampleRate: music.sampleRate })
        : null;
      check();

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const draw = canvas.getContext("2d");
      if (!draw) throw new ExportError("Não deu para preparar o vídeo neste navegador.");

      const target = new mb.BufferTarget();
      output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
      const video = new mb.CanvasSource(canvas, { codec: videoCodec, quality: new mb.Quality("high") });
      output.addVideoTrack(video, { frameRate: VIDEO_FPS });
      const audio = music && audioCodec ? new mb.AudioBufferSource({ codec: audioCodec, quality: new mb.Quality("high") }) : null;
      if (audio) output.addAudioTrack(audio);
      await output.start();
      check();

      const bars = barRects(plan.length);
      const totalFrames = plan.reduce((sum, segment) => sum + segment.frames, 0);
      const frameMs = 1000 / VIDEO_FPS;
      let done = 0;
      let percent = 0;

      for (const [index, segment] of plan.entries()) {
        flushSync(() => {
          setStageSlide(slide);
          setClock(0);
        });
        const stage = stageRef.current;
        if (!stage) throw new ExportError("Não deu para preparar a tela do vídeo.");
        await document.fonts.ready;
        await nextFrame();
        check();

        const layer = { scale: VIDEO_SCALE, width: VIDEO_STAGE.width, height: VIDEO_STAGE.height };
        const backdrop = stage.querySelector<HTMLElement>("[data-backdrop]");
        const frameElement = stage.querySelector("[data-slide-frame]");
        const background = getComputedStyle(frameElement ?? stage).backgroundColor;
        backdropCapture ??= backdrop ? await shot.createContext(backdrop, { ...layer, onCloneEachNode: freezeClone }) : null;
        capture ??= await shot.createContext(stage, { ...layer, onCloneEachNode: backdropCapture ? freezeContent : freezeClone });
        check();

        const animations = stage.getAnimations({ subtree: true });
        animations.forEach(animation => animation.pause());
        const backdropAnimations = new Set(backdropCapture && backdrop ? backdrop.getAnimations({ subtree: true }) : []);
        const backdropTiming = animationTiming([...backdropAnimations]);
        const contentTiming = animationTiming(animations.filter(animation => !backdropAnimations.has(animation)));
        const contentEnd = Math.max(contentTiming.end, slide.id === "commits" ? COUNTER_DURATION : 0);
        const color = getComputedStyle(stage).color;
        let frame: HTMLCanvasElement | null = null;
        let backdropFrame: HTMLCanvasElement | null = null;

        for (let f = 0; f < segment.frames; f++) {
          const t = f * frameMs;
          const previousTime = (f - 1) * frameMs;
          const updateContent = !frame || previousTime < contentEnd || contentTiming.loops;
          const updateBackdrop = backdropCapture !== null && (
            !backdropFrame || previousTime < backdropTiming.end ||
            (backdropTiming.loops && f % BACKDROP_FRAME_STEP === 0)
          );
          if (updateContent || updateBackdrop) {
            for (const animation of animations) animation.currentTime = t;
          }
          if (updateContent) {
            flushSync(() => setClock(t));
            frame = await shot.domToCanvas(capture);
            check();
          }
          if (updateBackdrop && backdropCapture) {
            backdropFrame = await shot.domToCanvas(backdropCapture);
            check();
          }
          if (backdropFrame) {
            draw.fillStyle = background;
            draw.fillRect(0, 0, width, height);
            draw.drawImage(backdropFrame, 0, 0, width, height);
          }
          draw.drawImage(frame!, 0, 0, width, height);
          drawBars(draw, bars, index, f / segment.frames, color);
          await video.add(done / VIDEO_FPS, 1 / VIDEO_FPS);
          check();
          done++;
          const next = Math.floor((done / totalFrames) * 100);
          if (next !== percent) {
            percent = next;
            setPhase({ kind: "rendering", percent });
          }
        }
      }

      if (audio && music) await audio.add(music);
      await output.finalize();
      check();
      if (!target.buffer) throw new ExportError("O vídeo saiu vazio. Tente de novo.");
      const file = new File([target.buffer], videoFilename(routeLogin, stats.year, slide.id), { type: "video/mp4" });
      setPhase({ kind: "done", file, url: URL.createObjectURL(file), withAudio: !!audio });
    })()
      .catch((error: unknown) => {
        if (error instanceof Aborted || abort.signal.aborted) return;
        console.error(error);
        setPhase({
          kind: "error",
          message: error instanceof ExportError ? error.message : "Não deu para gerar o vídeo. Tente de novo ou use outro navegador.",
        });
      })
      .finally(async () => {
        if (output && output.state !== "finalized" && output.state !== "canceled") await output.cancel().catch(() => {});
        if (capture && destroyCapture) destroyCapture(capture);
        if (backdropCapture && destroyCapture) destroyCapture(backdropCapture);
        if (!abort.signal.aborted) setStageSlide(null);
      });

    return () => {
      abort.abort();
      setStageSlide(null);
    };
  }, [slide, stats, routeLogin, attempt]);

  async function share(file: File) {
    try {
      await navigator.share({ files: [file], text: `Minha retrospectiva de ${stats.year} no GitHub.` });
    } catch (error) {
      if ((error as Error).name !== "AbortError") console.error(error);
    }
  }

  const canShareFiles = phase.kind === "done" && !!navigator.canShare?.({ files: [phase.file] });

  return (
    <div
      className={s.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="slide-video-title"
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === "Escape") onClose();
      }}
    >
      <h2 id="slide-video-title" className={s.title}>Vídeo: {slide.label}</h2>

      {phase.kind === "rendering" && (
        <>
          <p className={s.hint}>Gerando o vídeo desta tela. Mantenha esta aba aberta.</p>
          <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={phase.percent} aria-label="Progresso do vídeo">
            <div style={{ transform: `scaleX(${phase.percent / 100})` }} />
          </div>
          <p className={s.percent}>{phase.percent}%</p>
          <div className={s.actions}>
            <button type="button" className={s.button} onClick={onClose} autoFocus>
              Cancelar
            </button>
          </div>
        </>
      )}

      {phase.kind === "done" && (
        <>
          <video className={s.preview} src={phase.url} controls playsInline loop muted autoPlay />
          {!phase.withAudio && <p className={s.hint}>Este navegador não gerou o áudio: o vídeo saiu sem trilha.</p>}
          <div className={s.actions}>
            {canShareFiles && (
              <button ref={shareRef} type="button" className={`${s.button} ${s.primary}`} onClick={() => share(phase.file)}>
                Compartilhar
              </button>
            )}
            <a className={`${s.button} ${canShareFiles ? "" : s.primary}`} href={phase.url} download={phase.file.name}>
              Baixar vídeo
            </a>
            <button type="button" className={s.button} onClick={onClose}>
              Voltar ao story
            </button>
          </div>
        </>
      )}

      {phase.kind === "error" && (
        <>
          <p className={s.error} role="alert">{phase.message}</p>
          <div className={s.actions}>
            <button type="button" className={`${s.button} ${s.primary}`} onClick={() => setAttempt(n => n + 1)}>
              Tentar de novo
            </button>
            <button type="button" className={s.button} onClick={onClose}>
              Voltar ao story
            </button>
          </div>
        </>
      )}

      {stageSlide && createPortal(
        <div className={s.offscreen} aria-hidden="true" inert>
          <div
            ref={stageRef}
            className={`${player.stage} slide-theme-${stageSlide.theme}`}
            style={{ ...(paletteStyle(palette) as CSSProperties), width: VIDEO_STAGE.width, height: VIDEO_STAGE.height, borderRadius: 0, boxShadow: "none" }}
          >
            <MotionClock.Provider value={clock}>
              <div key={stageSlide.id} className={player.slideHost}>{content}</div>
            </MotionClock.Provider>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
