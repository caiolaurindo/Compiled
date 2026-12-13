// Gera os SVGs da marca do Compiled em public/brand e o favicon em public/.
// Uso: node scripts/generate-brand.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brandDir = join(root, "public", "brand");
mkdirSync(brandDir, { recursive: true });

// Níveis do grid de contribuições (mesmos valores de src/styles/tokens.css)
const LEVELS = {
  0: "#161b22",
  1: "#0e4429",
  2: "#006d32",
  3: "#26a641",
  4: "#39d353",
};
const BG = "#0d1117";
const TEXT_DARK_BG = "#e6edf3";
const TEXT_LIGHT_BG = "#0d1117";

// Variação B, "o ano compilando": começa escuro em cima e acende até o fim do C.
// "." = célula vazia (não desenhada)
const MARK = [
  "..21111",
  ".221111",
  "32.....",
  "33.....",
  "43.....",
  ".344444",
  "..44444",
];

// Versão simplificada para tamanhos pequenos (favicon 16/32px)
const MARK_SMALL = ["444", "4..", "444"];

const FONT_DISPLAY = "'Space Grotesk', 'Inter', 'Segoe UI', sans-serif";
const FONT_MONO = "'JetBrains Mono', 'Fira Code', Consolas, monospace";

const r = (n) => Math.round(n * 100) / 100;

/** Desenha o grid como <rect>s a partir de (ox, oy). */
function cells(pattern, { cell, gap, ox = 0, oy = 0, radius = 0.2 }) {
  const out = [];
  pattern.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      out.push(
        `<rect x="${r(ox + x * (cell + gap))}" y="${r(oy + y * (cell + gap))}" width="${r(cell)}" height="${r(cell)}" rx="${r(cell * radius)}" fill="${LEVELS[ch]}"/>`,
      );
    }),
  );
  return out.join("\n  ");
}

const size = (pattern, cell, gap) => ({
  w: pattern[0].length * cell + (pattern[0].length - 1) * gap,
  h: pattern.length * cell + (pattern.length - 1) * gap,
});

function svg(w, h, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${r(w)}" height="${r(h)}" viewBox="0 0 ${r(w)} ${r(h)}" role="img" aria-label="${title}">
  <title>${title}</title>
  ${body}
</svg>
`;
}

const files = {};

// 1. Símbolo (fundo transparente)
{
  const cell = 16, gap = 4;
  const { w, h } = size(MARK, cell, gap);
  files["brand/logo-mark.svg"] = svg(w, h, cells(MARK, { cell, gap }), "Compiled");
}

// 2. Ícone de app (fundo escuro, cantos arredondados) — 512x512
{
  const S = 512, cell = 44, gap = 12;
  const { w, h } = size(MARK, cell, gap);
  const body = `<rect width="${S}" height="${S}" rx="112" fill="${BG}"/>
  ${cells(MARK, { cell, gap, ox: (S - w) / 2, oy: (S - h) / 2 })}`;
  files["brand/app-icon.svg"] = svg(S, S, body, "Compiled");
}

// 3. Favicon (versão 3x3, legível em 16px)
{
  const S = 32, cell = 7, gap = 2;
  const { w, h } = size(MARK_SMALL, cell, gap);
  const body = `<rect width="${S}" height="${S}" rx="7" fill="${BG}"/>
  ${cells(MARK_SMALL, { cell, gap, ox: (S - w) / 2, oy: (S - h) / 2, radius: 0.18 })}`;
  files["favicon.svg"] = svg(S, S, body, "Compiled");
}

// 4. Logo horizontal: símbolo + "compiled"
function horizontal(textColor, withBg) {
  const cell = 8, gap = 2.4, pad = withBg ? 32 : 0;
  const { w: mw, h: mh } = size(MARK, cell, gap);
  const fontSize = 64, textX = pad + mw + 22, textW = fontSize * 4.45;
  const W = textX + textW + pad, H = mh + pad * 2;
  const body = `${withBg ? `<rect width="${r(W)}" height="${r(H)}" rx="20" fill="${BG}"/>\n  ` : ""}${cells(MARK, { cell, gap, ox: pad, oy: pad })}
  <text x="${r(textX)}" y="${r(pad + mh / 2)}" dominant-baseline="central" font-family="${FONT_DISPLAY}" font-weight="700" font-size="${fontSize}" letter-spacing="-2.5" fill="${textColor}">compiled</text>`;
  return svg(W, H, body, "Compiled");
}
files["brand/logo-horizontal.svg"] = horizontal(TEXT_DARK_BG, false);
files["brand/logo-horizontal-light.svg"] = horizontal(TEXT_LIGHT_BG, false);
files["brand/logo-horizontal-bg.svg"] = horizontal(TEXT_DARK_BG, true);

// 5. Logo em que o C é a primeira letra: [C]ompiled.
{
  const cell = 6.4, gap = 1.9;
  const { w: mw, h: mh } = size(MARK, cell, gap);
  const fontSize = 60, textX = mw + 8, textW = fontSize * 0.6 * 8;
  const body = `${cells(MARK, { cell, gap })}
  <text x="${r(textX)}" y="${r(mh / 2)}" dominant-baseline="central" font-family="${FONT_MONO}" font-weight="700" font-size="${fontSize}" fill="${TEXT_DARK_BG}">ompiled<tspan fill="${LEVELS[4]}">.</tspan></text>`;
  files["brand/logo-wordmark.svg"] = svg(textX + textW, mh, body, "Compiled");
}

for (const [name, content] of Object.entries(files)) {
  writeFileSync(join(root, "public", name), content);
  console.log("public/" + name);
}
