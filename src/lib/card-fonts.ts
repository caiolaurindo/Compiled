import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 500 | 700; style: "normal" };

const FILES: [string, string, 400 | 500 | 700][] = [
  ["Space Grotesk", "space-grotesk/files/space-grotesk-latin-400-normal.woff", 400],
  ["Space Grotesk", "space-grotesk/files/space-grotesk-latin-500-normal.woff", 500],
  ["Space Grotesk", "space-grotesk/files/space-grotesk-latin-700-normal.woff", 700],
  ["JetBrains Mono", "jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff", 400],
  ["JetBrains Mono", "jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff", 700],
  ["Unbounded", "unbounded/files/unbounded-latin-700-normal.woff", 700],
];

let cached: Promise<Font[]> | null = null;

/** Fontes da marca para a geração de imagem (lidas uma vez por processo). */
export function cardFonts(): Promise<Font[]> {
  cached ??= Promise.all(
    FILES.map(async ([name, file, weight]) => {
      const buf = await readFile(path.join(process.cwd(), "node_modules/@fontsource", file));
      return { name, data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer, weight, style: "normal" as const };
    }),
  );
  return cached;
}
