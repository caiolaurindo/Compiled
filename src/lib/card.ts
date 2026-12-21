import { type RetrospectiveOptions } from "./retrospective";

export const CARD_SIZE = {
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
};
export type CardFormat = keyof typeof CARD_SIZE;
export type CardScope = "public" | "self";
export type CardVariant = "retrospective" | "personality" | "roast";

export const cardLabels: Record<CardVariant, string> = {
  retrospective: "Retrospectiva",
  personality: "Personalidade",
  roast: "Roast",
};

interface CardOptions extends RetrospectiveOptions {
  format: CardFormat;
  timeZone: string;
  scope: CardScope;
  variant?: CardVariant;
  download?: boolean;
}

export function parseCardVariant(value: string | string[] | null | undefined): CardVariant {
  return value === "personality" || value === "roast" ? value : "retrospective";
}

export function cardFilename(login: string, year: number, format: CardFormat, variant: CardVariant): string {
  const suffix = variant === "personality" ? "-personalidade" : variant === "roast" ? "-roast" : "";
  return `recompiled-${login}-${year}${suffix}-${format}.png`;
}

export function cardPath(login: string, options: CardOptions): string {
  const query = new URLSearchParams({
    format: options.format,
    year: String(options.year),
    theme: options.palette,
    tz: options.timeZone,
    scope: options.scope,
  });
  if (options.variant && options.variant !== "retrospective") query.set("variant", options.variant);
  if (options.download) query.set("download", "1");
  return `/api/card/${encodeURIComponent(login)}?${query}`;
}

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
const PNG_END = [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130];

export async function readPng(response: Response): Promise<Blob> {
  if (!response.ok || response.headers.get("content-type")?.split(";")[0] !== "image/png") {
    throw new Error("O card não retornou uma imagem PNG.");
  }
  const blob = await response.blob();
  const bytes = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
  const end = new Uint8Array(await blob.slice(-PNG_END.length).arrayBuffer());
  if (blob.size < 57 || !PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)
    || new DataView(bytes.buffer).getUint32(8) !== 13 || new TextDecoder().decode(bytes.slice(12)) !== "IHDR"
    || !PNG_END.every((byte, i) => end[i] === byte)) {
    throw new Error("O PNG do card está incompleto.");
  }
  return blob;
}
