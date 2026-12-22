/** Exportação dos stories em vídeo: cálculos sem dependência do navegador. */

export interface Soundtrack {
  src: string;
  /** Onde o áudio dos vídeos começa, em segundos: um story curto deve pegar a parte reconhecível. */
  videoStart: number;
}

export const SOUNDTRACKS = {
  lofi: { src: "/audio/retrospectiva.m4a", videoStart: 0 },
  /** Jingle Bells em lofi, gerada por scripts/generate-christmas-track.mjs. A melodia entra após 4 compassos (11,25 s). */
  christmas: { src: "/audio/retrospectiva-natal.m4a", videoStart: 11.25 },
} as const satisfies Record<string, Soundtrack>;

/** Trilha do player e dos vídeos: a de Natal em dezembro (no fuso de quem vê), a lofi no resto do ano. */
export function soundtrackFor(date: Date = new Date()): Soundtrack {
  return date.getMonth() === 11 ? SOUNDTRACKS.christmas : SOUNDTRACKS.lofi;
}
export const VIDEO_FPS = 30;
/** Tamanho do palco em CSS px; o vídeo sai em 3× (1080×1920). */
export const VIDEO_STAGE = { width: 360, height: 640 } as const;
export const VIDEO_SCALE = 3;
export const VIDEO_SIZE = { width: VIDEO_STAGE.width * VIDEO_SCALE, height: VIDEO_STAGE.height * VIDEO_SCALE } as const;
/** Duração usada para telas que no player esperam o toque (sem avanço automático). */
export const VIDEO_STILL_DURATION = 6500;
export const AUDIO_FADE_SECONDS = 1.2;
export const MEME_BACKGROUND_VOLUME = 0.1;

export interface VideoSlideInput {
  id: string;
  duration?: number | null;
}

export interface VideoSegment {
  id: string;
  /** Duração da tela em ms. */
  duration: number;
  frames: number;
}

/** As telas escolhidas, na ordem dos stories, com a quantidade de quadros de cada uma. */
export function videoPlan(slides: VideoSlideInput[], selected: ReadonlySet<string>, fps = VIDEO_FPS): VideoSegment[] {
  return slides
    .filter(slide => selected.has(slide.id))
    .map(slide => {
      const duration = slide.duration ?? VIDEO_STILL_DURATION;
      return { id: slide.id, duration, frames: Math.max(1, Math.round((duration / 1000) * fps)) };
    });
}

export function planSeconds(plan: VideoSegment[], fps = VIDEO_FPS): number {
  return plan.reduce((sum, segment) => sum + segment.frames, 0) / fps;
}

/**
 * Repete a trilha até `length` amostras, como o player faz em loop,
 * e baixa o volume no fim para o vídeo não terminar num corte seco.
 */
export function loopWithFade(
  source: Float32Array,
  length: number,
  sampleRate: number,
  fadeSeconds = AUDIO_FADE_SECONDS,
  startSeconds = 0,
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(length);
  if (source.length === 0) return out;
  const fade = Math.min(length, Math.round(fadeSeconds * sampleRate));
  const fadeStart = length - fade;
  const offset = Math.round(startSeconds * sampleRate) % source.length;
  for (let i = 0; i < length; i++) {
    const gain = i < fadeStart ? 1 : (length - i) / fade;
    out[i] = source[(i + offset) % source.length] * gain;
  }
  return out;
}

export interface BarRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Barras de progresso no topo, nas mesmas medidas do player
 * (padding 3.6cqw × 4cqw, gap 1.2cqw, 3px de altura), já em pixels do vídeo.
 */
export function barRects(count: number, stageWidth: number = VIDEO_STAGE.width, scale: number = VIDEO_SCALE): BarRect[] {
  if (count <= 0) return [];
  const cqw = stageWidth / 100;
  const side = 4 * cqw;
  const gap = 1.2 * cqw;
  const width = (stageWidth - side * 2 - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({
    x: (side + i * (width + gap)) * scale,
    y: 3.6 * cqw * scale,
    width: width * scale,
    height: 3 * scale,
  }));
}

export function videoFilename(login: string, year: number, slideId: string): string {
  return `recompiled-${login}-${year}-${slideId}.mp4`;
}
