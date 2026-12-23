"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { paletteStyle, type PaletteId } from "@/lib/brand";
import { CARD_SIZE } from "@/lib/card";
import type { YearStats } from "@/types/stats";
import type { SlideDef } from "@/components/slides/Slide";
import player from "./player.module.css";
import s from "./slide-export.module.css";

const SCALE = 3;
const WIDTH = CARD_SIZE.story.width / SCALE;
const HEIGHT = CARD_SIZE.story.height / SCALE;
const SVG_MASK = /^url\((["']?)(data:image\/svg\+xml.*?)\1\)$/i;
const maskImages = new Map<string, Promise<string>>();

interface Props {
  stats: YearStats;
  slide: SlideDef;
  palette: PaletteId;
  routeLogin: string;
  endTime: number;
  onClose: () => void;
}

type Phase =
  | { kind: "rendering" }
  | { kind: "done"; file: File; url: string; videoFallback: boolean }
  | { kind: "error" };

async function rasterizeMask(src: string, coverStage: boolean) {
  const image = new Image();
  image.src = src;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = coverStage ? WIDTH : image.naturalWidth;
  canvas.height = coverStage ? HEIGHT : image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) return src;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

async function freezeClone(node: Node) {
  if (!(node instanceof HTMLElement)) return;
  node.style.animation = "none";
  node.style.transition = "none";
  if (node.tagName === "BUTTON") node.style.visibility = "hidden";

  // O SVG da captura pode descartar máscaras que também são SVG.
  const mask = node.style.maskImage || node.style.getPropertyValue("-webkit-mask-image");
  const src = SVG_MASK.exec(mask)?.[2];
  if (!src) return;
  const size = node.style.maskSize || node.style.getPropertyValue("-webkit-mask-size");
  const coverStage = size.includes("%");
  const key = `${coverStage}:${src}`;
  let rendered = maskImages.get(key);
  if (!rendered) {
    rendered = rasterizeMask(src, coverStage).catch(() => {
      maskImages.delete(key);
      return src;
    });
    maskImages.set(key, rendered);
  }
  const url = `url("${await rendered}")`;
  node.style.setProperty("-webkit-mask-image", url);
  node.style.maskImage = url;
}

function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob?.type === "image/png" && blob.size) resolve(blob);
      else reject(new Error("A captura ficou vazia."));
    }, "image/png");
  });
}

export function SlideExport({ stats, slide, palette, routeLogin, endTime, onClose }: Props) {
  const [phase, setPhase] = useState<Phase>({ kind: "rendering" });
  const [shareError, setShareError] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const downloadRef = useRef<HTMLAnchorElement>(null);
  const objectUrl = useRef<string | null>(null);
  const rendering = phase.kind === "rendering";
  const filename = `recompiled-${routeLogin}-${stats.year}-${slide.id}`;
  const audio = slide.audio;

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  useEffect(() => {
    if (phase.kind === "done") downloadRef.current?.focus();
  }, [phase.kind]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!rendering || !stage) return;
    const abort = new AbortController();
    const { signal } = abort;

    const capture = async () => {
      const [{ domToCanvas }] = await Promise.all([import("modern-screenshot"), document.fonts.ready]);
      signal.throwIfAborted();

      for (const animation of stage.getAnimations({ subtree: true })) {
        const end = Number(animation.effect?.getComputedTiming().endTime ?? 0);
        animation.pause();
        animation.currentTime = Number.isFinite(end) ? Math.max(endTime, end) : endTime;
      }

      const canvas = await domToCanvas(stage, {
        width: WIDTH,
        height: HEIGHT,
        scale: SCALE,
        timeout: 4000,
        onCloneEachNode: freezeClone,
      });
      signal.throwIfAborted();
      let video: Blob | undefined;
      if (audio && typeof VideoEncoder !== "undefined" && typeof OfflineAudioContext !== "undefined") {
        try {
          const { encodeMemeVideo } = await import("./meme-video");
          video = await encodeMemeVideo(canvas, audio, endTime, signal);
        } catch {
          signal.throwIfAborted();
        }
      }
      const blob = video ?? await canvasToPng(canvas);
      signal.throwIfAborted();
      const file = new File([blob], `${filename}.${video ? "mp4" : "png"}`, { type: blob.type });
      const url = URL.createObjectURL(file);
      objectUrl.current = url;
      setPhase({ kind: "done", file, url, videoFallback: !!audio && !video });
    };
    void capture().catch(() => {
      if (!signal.aborted) setPhase({ kind: "error" });
    });
    return () => abort.abort();
  }, [audio, endTime, filename, rendering]);

  const isVideo = phase.kind === "done" && phase.file.type === "video/mp4";
  const canShareFiles = phase.kind === "done" && typeof navigator.share === "function" &&
    navigator.canShare?.({ files: [phase.file] });

  async function share(file: File) {
    try {
      await navigator.share({ files: [file], text: `Minha retrospectiva de ${stats.year} no GitHub.` });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setShareError(true);
    }
  }

  return (
    <div
      className={s.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="slide-export-title"
      onKeyDown={event => {
        event.stopPropagation();
        if (event.key === "Escape") onClose();
      }}
    >
      <h2 id="slide-export-title" className={s.title}>{slide.label}</h2>

      {rendering && (
        <>
          <p className={s.hint} role="status">{audio ? "Preparando o vídeo do meme…" : "Preparando a imagem…"}</p>
          <button type="button" className={s.button} onClick={onClose} autoFocus>Cancelar</button>
        </>
      )}

      {phase.kind === "done" && (
        <>
          {isVideo
            ? <video className={s.preview} src={phase.url} controls playsInline aria-label="Prévia do vídeo do meme" />
            : <img className={s.preview} src={phase.url} alt={`Prévia de ${slide.label}`} />}
          {phase.videoFallback && <p className={s.hint} role="status">O vídeo com áudio não ficou disponível. A imagem está pronta para baixar.</p>}
          {shareError && <p className={s.hint} role="alert">Não deu para compartilhar. Você pode baixar o arquivo.</p>}
          <div className={s.actions}>
            {canShareFiles && (
              <button type="button" className={`${s.button} ${s.primary}`} onClick={() => share(phase.file)}>
                Compartilhar
              </button>
            )}
            <a ref={downloadRef} className={`${s.button} ${canShareFiles ? "" : s.primary}`} href={phase.url} download={phase.file.name}>
              {isVideo ? "Baixar vídeo" : "Baixar imagem"}
            </a>
            <button type="button" className={s.button} onClick={onClose}>Voltar ao story</button>
          </div>
        </>
      )}

      {phase.kind === "error" && (
        <>
          <p className={s.hint} role="alert">Não deu para capturar a tela. Tente novamente.</p>
          <div className={s.actions}>
            <button type="button" className={`${s.button} ${s.primary}`} onClick={() => setPhase({ kind: "rendering" })} autoFocus>
              Tentar de novo
            </button>
            <button type="button" className={s.button} onClick={onClose}>Voltar ao story</button>
          </div>
        </>
      )}

      {rendering && createPortal(
        <div className={s.offscreen} aria-hidden="true" inert>
          <div
            ref={stageRef}
            className={`${player.stage} slide-theme-${slide.theme}`}
            style={{ ...(paletteStyle(palette) as CSSProperties), width: WIDTH, height: HEIGHT, borderRadius: 0, boxShadow: "none" }}
          >
            <div className={player.slideHost}>
              {slide.render(stats, { routeLogin, restart: () => {}, sharePersonality: () => {}, still: true })}
            </div>
            <div className={player.top}>
              <div className={player.bar}><div className={player.fill} /></div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
