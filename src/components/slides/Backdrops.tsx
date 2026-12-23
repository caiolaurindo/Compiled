import type { CSSProperties, ReactNode } from "react";
import { Cells } from "@/components/ui/Cells";
import b from "./backdrops.module.css";

/**
 * Fundos das telas. Cada um nasce do assunto da tela (o grid, o relógio, o diff…),
 * usa só as cores da paleta e fica atrás do conteúdo, sem receber toques.
 */

/** Sequência pseudoaleatória estável: o mesmo fundo no story, na captura e no servidor. */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const vars = (values: Record<string, string | number>) => values as CSSProperties;

/**
 * Máscaras de textura orgânica (aquarela e veios de mármore) geradas com ruído em SVG.
 * O ruído só define onde a tinta pega; a cor vem da paleta, então funciona em todas.
 */
const svgMask = (filter: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 360 640' preserveAspectRatio='none'><filter id='f' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'>${filter}</filter><rect width='360' height='640' filter='url(#f)'/></svg>`,
  )}")`;

/** Manchas de aquarela: ruído de baixa frequência cortado num limiar. */
const wash = (seed: number, frequency: string, gain: number, offset: number) =>
  svgMask(
    `<feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='5' seed='${seed}'/>` +
      `<feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${gain} 0 0 0 ${offset}'/>`,
  );

/**
 * Veios: só uma faixa estreita em torno do meio do ruído vira linha. O ruído fractal fica perto
 * de 0,5, então a faixa precisa ser bem fina (uma entrada acesa entre 61).
 */
const VEIN_TABLE = Array.from({ length: 61 }, (_, i) => (i === 30 ? 1 : Math.abs(i - 30) === 1 ? 0.35 : 0)).join(" ");

const veins = (seed: number) =>
  svgMask(
    `<feTurbulence type='fractalNoise' baseFrequency='0.0045 0.011' numOctaves='6' seed='${seed}'/>` +
      `<feComponentTransfer><feFuncR type='table' tableValues='${VEIN_TABLE}'/></feComponentTransfer>` +
      `<feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.6 0 0 0 0'/>`,
  );

const textures = {
  washA: wash(3, "0.0042", 6, -3.05),
  washB: wash(11, "0.0075", 7, -3.75),
  veins: veins(7),
};

/**
 * Camada atrás do conteúdo: o efeito da tela e o granulado. A textura de tinta só entra nas
 * telas em que não disputa com os dados.
 */
export function Backdrop({ children, texture }: { children?: ReactNode; texture?: boolean }) {
  return (
    <div className={b.backdrop} aria-hidden="true" data-backdrop="">
      {texture && (
        <div className={b.texture}>
          <i className={b.washA} style={vars({ "--mask": textures.washA })} />
          <i className={b.washB} style={vars({ "--mask": textures.washB })} />
          <i className={b.veins} style={vars({ "--mask": textures.veins })} />
        </div>
      )}
      {children}
      <div className={b.grain} />
    </div>
  );
}

/** O ano inteiro: só um brilho no canto, para não disputar com o grid. */
export function CornerGlow() {
  return <div className={b.cornerGlow} />;
}

/** Sequência: faixas diagonais correndo, como em alta velocidade. */
export function SpeedStripes() {
  return <div className={b.stripes} />;
}
/** Horário de pico: um relógio de 24 células com o ponteiro parando na hora. */
export function ClockDial({ hour }: { hour: number }) {
  return (
    <div className={b.dial} style={vars({ "--hour": hour })}>
      {Array.from({ length: 24 }, (_, i) => (
        <i key={i} className={`${b.tick} ${i % 6 === 0 ? b.tickMajor : ""} ${i === hour ? b.tickPeak : ""}`} style={vars({ "--i": i })} />
      ))}
      <div className={b.hand} />
      <div className={b.hub} />
    </div>
  );
}

/** Lua em células: um círculo menos outro deslocado. */
const moon = Array.from({ length: 11 }, (_, r) =>
  Array.from({ length: 11 }, (_, c) => {
    const lit = (r - 5) ** 2 + (c - 5) ** 2 <= 26;
    const shadow = (r - 3.6) ** 2 + (c - 7.4) ** 2 <= 20;
    if (!lit || shadow) return -1;
    const edge = (r - 3.6) ** 2 + (c - 7.4) ** 2 <= 30;
    return edge ? 3 : 4;
  }),
);

/** Madrugada: céu de estrelas quadradas piscando e uma lua de pixels. */
export function NightSky() {
  return (
    <>
      <div className={b.skyGlow} />
      {Array.from({ length: 38 }, (_, i) => (
        <i
          key={i}
          className={b.star}
          style={vars({
            "--x": `${noise(i) * 100}%`,
            "--y": `${noise(i + 100) * 100}%`,
            "--s": `${0.7 + noise(i + 200) * 1.1}cqw`,
            "--dur": `${2.2 + noise(i + 300) * 2.4}s`,
            "--delay": `${-noise(i + 400) * 4}s`,
          })}
        />
      ))}
      <div className={b.moon}>
        <Cells matrix={moon} size="2.2cqw" gap="0.45cqw" />
      </div>
    </>
  );
}

/** Sexta: o sol se pondo no fim do expediente, baixo, longe do texto. */
export function Sunset() {
  return (
    <div className={b.sunset}>
      <div className={b.sun} />
    </div>
  );
}
/** Projeto favorito: um grafo de branches sendo desenhado. */
export function BranchGraph() {
  const nodes: [number, number, boolean][] = [
    [74, 12, false], [74, 30, false], [88, 46, false], [88, 62, false], [74, 80, true],
    [74, 98, false], [60, 114, false], [60, 130, false], [74, 148, true], [74, 166, false],
  ];
  return (
    <svg className={b.graph} viewBox="0 0 100 178" preserveAspectRatio="xMidYMid slice">
      <path className={b.lineMain} pathLength={1} d="M74 -4 V182" />
      <path className={b.lineBranch} pathLength={1} d="M74 30 C74 40 88 36 88 46 V62 C88 72 74 70 74 80" style={vars({ "--delay": "0.5s" })} />
      <path className={b.lineBranch} pathLength={1} d="M74 98 C74 108 60 104 60 114 V130 C60 140 74 138 74 148" style={vars({ "--delay": "1s" })} />
      {nodes.map(([x, y, merge], i) => (
        <rect
          key={i}
          className={merge ? b.nodeMerge : b.node}
          x={x - (merge ? 2.6 : 2)}
          y={y - (merge ? 2.6 : 2)}
          width={merge ? 5.2 : 4}
          height={merge ? 5.2 : 4}
          rx={merge ? 1.1 : 0.8}
          style={vars({ "--delay": `${0.2 + i * 0.14}s` })}
        />
      ))}
    </svg>
  );
}

/** Entregas: um diff rolando, com linhas adicionadas e removidas. */
export function DiffScroll() {
  const rows = Array.from({ length: 22 }, (_, i) => ({
    kind: noise(i + 5) > 0.72 ? "removed" : noise(i + 9) > 0.35 ? "added" : "context",
    indent: Math.floor(noise(i + 13) * 4),
    width: 22 + noise(i + 17) * 50,
  }));
  const list = (copy: number) =>
    rows.map((row, i) => (
      <div key={`${copy}-${i}`} className={`${b.diffRow} ${b[row.kind]}`}>
        <i className={b.diffMark} />
        <i className={b.diffCode} style={vars({ "--indent": row.indent, "--w": `${row.width}%` })} />
      </div>
    ));
  return (
    <div className={b.diff}>
      <div className={b.diffRun}>
        {list(0)}
        {list(1)}
      </div>
    </div>
  );
}

/** Mês top: um holofote sobre a barra do mês. */
export function Spotlight({ month }: { month: number }) {
  return (
    <>
      <div className={b.beam} style={vars({ "--month": month })} />
      <div className={b.floorGlow} style={vars({ "--month": month })} />
    </>
  );
}

/** Personalidade: raios girando atrás do emblema. */
export function Sunburst() {
  return <div className={b.rays} />;
}

/** Ano vazio: o grid apagado com um cursor piscando. */
export function WaitingCursor() {
  return (
    <div className={`${b.grid} ${b.emptyGrid}`}>
      <i className={b.cursor} />
    </div>
  );
}
