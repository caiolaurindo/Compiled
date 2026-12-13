"use client";

import { useEffect, useRef, useState } from "react";
import { ShareCard } from "@/components/share/ShareCard";
import { SlideFrame, type SlideContext, type SlideProps } from "./Slide";
import s from "./slides.module.css";

interface Props extends SlideProps {
  ctx: SlideContext;
  url: string;
  shareUrl: string;
}

/** Última tela: o card pronto, com download e compartilhamento. */
export function ShareSlide({ stats, ctx, url, shareUrl }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(e.contentRect.width / 1080, e.contentRect.height / 1920)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const image = (format: "story" | "landscape", download = false) =>
    `/api/card/${ctx.routeLogin}?format=${format}&year=${stats.year}${download ? "&download=1" : ""}`;

  async function share() {
    const text = `Meu ${stats.year} em código: ${stats.archetype.title}.`;
    try {
      const blob = await fetch(image("story")).then(r => r.blob());
      const file = new File([blob], `compiled-${stats.login}-${stats.year}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text, url: shareUrl });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setStatus("Link copiado.");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Não deu para compartilhar. Baixe a imagem e poste direto.");
    }
  }

  return (
    <SlideFrame theme="dark" className={s.share} label="Compartilhar">
      <div className={s.preview} ref={box}>
        <div style={{ transform: `scale(${scale})`, visibility: scale ? "visible" : "hidden" }}>
          <ShareCard stats={stats} format="story" url={url} />
        </div>
      </div>
      <div className={s.actions} onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        <button type="button" className={`${s.button} ${s.primary}`} onClick={share}>
          Compartilhar
        </button>
        <a className={s.button} href={image("story", true)} download>
          Baixar para stories
        </a>
        <a className={s.button} href={image("landscape", true)} download>
          Baixar paisagem
        </a>
        <button type="button" className={s.button} onClick={ctx.restart}>
          Ver de novo
        </button>
      </div>
      <p className={s.small} role="status">
        {status ?? " "}
      </p>
    </SlideFrame>
  );
}
