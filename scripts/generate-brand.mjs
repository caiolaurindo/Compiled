// Gera os SVGs da marca do recompiled em public/brand e o favicon em public/.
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

// Símbolo do recompiled: "re" em quadradinhos com sombra (mesmo desenho de logoPattern em src/lib/brand.ts).
// Letras no nível 4, sombra no nível 1 uma célula para baixo e para a direita. "." = célula vazia.
const MARK = [
  "44.44..444..",
  "44444144144.",
  "444111441441",
  "4411..444441",
  "441...441111",
  "441...441...",
  "441....4444.",
  ".11.....1111",
];

const FONT_BRAND = "'Unbounded', 'Space Grotesk', 'Segoe UI', sans-serif";
// Largura de "recompiled" na Unbounded 700, em em (medida no arquivo da fonte).
const WORD_EM = 7.06;
const TRACKING = -0.04;
const wordWidth = (fontSize) => fontSize * (WORD_EM + TRACKING * 9);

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

function word(x, y, fontSize, color) {
  return `<text x="${r(x)}" y="${r(y)}" dominant-baseline="central" font-family="${FONT_BRAND}" font-weight="700" font-size="${fontSize}" letter-spacing="${r(fontSize * TRACKING)}" fill="${color}">recompiled</text>`;
}

const files = {};

// 1. Símbolo (fundo transparente)
{
  const cell = 16, gap = 4;
  const { w, h } = size(MARK, cell, gap);
  files["brand/logo-mark.svg"] = svg(w, h, cells(MARK, { cell, gap }), "recompiled");
}

// 2. Ícone de app (fundo escuro, cantos arredondados) — 512x512
{
  const S = 512, cell = 30, gap = 5;
  const { w, h } = size(MARK, cell, gap);
  const body = `<rect width="${S}" height="${S}" rx="112" fill="${BG}"/>
  ${cells(MARK, { cell, gap, ox: (S - w) / 2, oy: (S - h) / 2 })}`;
  files["brand/app-icon.svg"] = svg(S, S, body, "recompiled");
}

// 3. Favicon (o mesmo "re" com sombra, ocupando quase todo o quadrado)
{
  const S = 32, cell = 2.2, gap = 0.3;
  const { w, h } = size(MARK, cell, gap);
  const body = `<rect width="${S}" height="${S}" rx="7" fill="${BG}"/>
  ${cells(MARK, { cell, gap, ox: (S - w) / 2, oy: (S - h) / 2, radius: 0.18 })}`;
  files["favicon.svg"] = svg(S, S, body, "recompiled");
}

// 4. Logo horizontal: símbolo + "recompiled"
function horizontal(textColor, withBg) {
  const cell = 6, gap = 1.5, pad = withBg ? 32 : 0;
  const { w: mw, h: mh } = size(MARK, cell, gap);
  const fontSize = 52, textX = pad + mw + 22;
  const W = textX + wordWidth(fontSize) + pad, H = mh + pad * 2;
  const body = `${withBg ? `<rect width="${r(W)}" height="${r(H)}" rx="20" fill="${BG}"/>\n  ` : ""}${cells(MARK, { cell, gap, ox: pad, oy: pad })}
  ${word(textX, pad + mh / 2, fontSize, textColor)}`;
  return svg(W, H, body, "recompiled");
}
files["brand/logo-horizontal.svg"] = horizontal(TEXT_DARK_BG, false);
files["brand/logo-horizontal-light.svg"] = horizontal(TEXT_LIGHT_BG, false);
files["brand/logo-horizontal-bg.svg"] = horizontal(TEXT_DARK_BG, true);

// 5. Só o nome, em branco (é o logo do topo da página inicial).
{
  const fontSize = 64, H = 80;
  files["brand/logo-wordmark.svg"] = svg(wordWidth(fontSize), H, word(0, H / 2, fontSize, TEXT_DARK_BG), "recompiled");
}

for (const [name, content] of Object.entries(files)) {
  writeFileSync(join(root, "public", name), content);
  console.log("public/" + name);
}
