"use client";

import { useEffect, useRef, useState } from "react";
import { palettes, type PaletteId } from "@/lib/brand";
import { CARD_SIZE, cardFilename, cardLabels, cardPath, readPng, type CardFormat, type CardScope, type CardVariant } from "@/lib/card";
import { ShareCard } from "@/components/share/ShareCard";
import { SlideFrame, type SlideContext, type SlideProps } from "./Slide";
import s from "./slides.module.css";

interface Props extends SlideProps {
  ctx: SlideContext;
  url: string;
  shareUrl: string;
  palette: PaletteId;
  timeZone: string;
  personal: boolean;
  variant: CardVariant;
  onVariantChange: (variant: CardVariant) => void;
}

/** Última tela: o card pronto, com download e compartilhamento. */
export function ShareSlide({ stats, ctx, url, shareUrl, palette, timeZone, personal, variant, onVariantChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const prepared = useRef<{ path: string; file: File } | null>(null);
  const scope: CardScope = personal ? "self" : "public";
  const image = (format: CardFormat, download = false) =>
    cardPath(ctx.routeLogin, { format, year: stats.year, palette, timeZone, scope, download, variant });
  const storyPath = image("story");
  const filename = cardFilename(ctx.routeLogin, stats.year, "story", variant);
  const publicLink = new URL(shareUrl);
  if (variant !== "retrospective") publicLink.searchParams.set("card", variant);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const { width, height } = CARD_SIZE.story;
    const ro = new ResizeObserver(([e]) => setScale(Math.min(e.contentRect.width / width, e.contentRect.height / height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    // Prepara o arquivo antes do clique para preservar o gesto exigido pelo compartilhamento nativo.
    if (!navigator.share || !navigator.canShare?.({ files: [new File([], filename, { type: "image/png" })] })) return;
    const controller = new AbortController();
    fetch(storyPath, { signal: controller.signal })
      .then(readPng)
      .then(blob => {
        if (!controller.signal.aborted) prepared.current = { path: storyPath, file: new File([blob], filename, { type: "image/png" }) };
      })
      .catch(() => { /* O link continua disponível se a imagem não puder ser carregada. */ });
    return () => controller.abort();
  }, [storyPath, filename]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicLink.href);
      setStatus("Link público copiado.");
    } catch {
      setStatus("Não foi possível copiar. Abra o link público abaixo.");
    }
  }

  async function share() {
    if (!navigator.share) return copyLink();
    const text = {
      personality: `Minha personalidade na retrospectiva de ${stats.year} no GitHub.`,
      retrospective: `Minha retrospectiva de ${stats.year} no GitHub.`,
      roast: `Meu Roast da retrospectiva de ${stats.year} no GitHub.`,
    }[variant];
    const file = prepared.current?.path === storyPath ? prepared.current.file : undefined;
    try {
      await navigator.share(file && navigator.canShare?.({ files: [file] })
        ? { files: [file], text, url: publicLink.href }
        : { text, url: publicLink.href });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setStatus("Não deu para compartilhar. Copie o link ou baixe a imagem.");
    }
  }

  return (
    <SlideFrame theme="dark" className={s.share} label="Compartilhar" texture>
      {stats.commits > 0 && (
        <fieldset
          className={s.cardSelector}
          onKeyDown={event => {
            if (event.key.startsWith("Arrow")) event.stopPropagation();
          }}
        >
          <legend className="visually-hidden">Card para compartilhar</legend>
          {(Object.keys(cardLabels) as CardVariant[]).map(option => (
            <label key={option}>
              <input
                type="radio"
                name="card"
                value={option}
                checked={variant === option}
                onChange={() => {
                  onVariantChange(option);
                  setStatus(null);
                }}
              />
              <span>{cardLabels[option]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className={s.preview} ref={box}>
        <div style={{ transform: `translateX(-50%) scale(${scale})`, visibility: scale ? "visible" : "hidden" }}>
          <ShareCard stats={stats} format="story" url={url} palette={palettes[palette]} variant={variant} />
        </div>
      </div>
      {personal && <p className={s.small}>Seu card pode incluir atividade privada. O link usa apenas dados públicos.</p>}
      {/* Hierarquia: compartilhar em destaque, os downloads lado a lado e as ações secundárias por último. */}
      <div className={s.actions}>
        <button type="button" className={`${s.button} ${s.primary} ${s.wide}`} onClick={share}>
          Compartilhar
        </button>
        <a className={s.button} href={image("story", true)} download>
          Baixar stories
        </a>
        <a className={s.button} href={image("landscape", true)} download>
          Baixar paisagem
        </a>
        <button type="button" className={`${s.button} ${s.ghost}`} onClick={copyLink}>
          Copiar link
        </button>
        <button type="button" className={`${s.button} ${s.ghost}`} onClick={ctx.restart}>
          Ver de novo
        </button>
      </div>
      <p className={s.small} role="status">
        {status}
      </p>
      {status?.startsWith("Não foi possível copiar") && <a className={s.small} href={publicLink.href}>Abrir link público</a>}
    </SlideFrame>
  );
}
