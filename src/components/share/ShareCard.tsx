/**
 * Card de compartilhamento, nos formatos stories (1080×1920) e paisagem (1200×630).
 *
 * Feito só com flexbox, posição absoluta e estilos inline para funcionar igual
 * no navegador e na geração de imagem (next/og). Não use grid nem classes aqui.
 */
import type { CSSProperties, ReactNode } from "react";
import type { YearStats } from "@/types/stats";
import { colors, logoPattern, palettes, type PaletteId } from "@/lib/brand";
import { pixelMatrix, logoMatrix } from "@/lib/cells/glyphs";
import { personalityMatrix } from "@/lib/cells/personalities";
import { CARD_SIZE, type CardFormat, type CardVariant } from "@/lib/card";
import { yearLayout } from "@/lib/cells/year";
import { MONTHS, WEEKDAYS_SHORT, compact, decimal, hourNickname, shortDate } from "@/lib/stats/labels";
import { roastFor } from "@/lib/stats/roast";

type CardPalette = (typeof palettes)[PaletteId];

interface CardProps {
  stats: YearStats;
  url: string;
  palette: CardPalette;
}

const DISPLAY = "Space Grotesk";
const MONO = "JetBrains Mono";
const BRAND = "Unbounded";

/* ---------- peças de células ---------- */

function Matrix({ rows, size, gap, levels, radius = 0.2, glow }: { rows: number[][]; size: number; gap: number; levels: readonly string[]; radius?: number; glow?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap }}>
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", gap }}>
          {row.map((lv, c) => (
            <div key={c} style={{
              width: size, height: size, borderRadius: size * radius, background: lv < 0 ? "transparent" : levels[lv],
              ...(lv === 4 && glow ? { boxShadow: glow } : {}),
            }} />
          ))}
        </div>
      ))}
    </div>
  );
}

const logoRows = logoMatrix(logoPattern);

function Strip({ stats, cols, rows, size, gap, levels }: { stats: YearStats; cols: number; rows: number; size: number; gap: number; levels: CardPalette["levels"] }) {
  // Cada célula é uma fração igual; preenche coluna a coluna.
  const n = cols * rows;
  const flat: number[] = [];
  stats.languages.forEach((l, i) => {
    const k = Math.round((l.percent * n) / 100);
    for (let j = 0; j < k; j++) flat.push(4 - i);
  });
  while (flat.length < n) flat.push(flat[flat.length - 1] ?? 1);
  flat.length = n;
  const matrix = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => flat[c * rows + r]));
  return <Matrix rows={matrix} size={size} gap={gap} levels={levels} />;
}

/** Grid do ano com o pico circulado e a maior sequência marcada. */
function YearGrid({ stats, size, width, font, top, height, levels }: { stats: YearStats; size: number; width: number; font: number; top: number; height: number; levels: CardPalette["levels"] }) {
  const { weeks, pos, levelAt, indexOf } = yearLayout(stats.calendar);
  const gap = (width - size * weeks) / (weeks - 1);
  const step = size + gap;
  const gridH = 7 * step - gap;
  const matrix = Array.from({ length: 7 }, (_, r) => Array.from({ length: weeks }, (_, c) => levelAt(c, r) ?? -1));
  const marks: ReactNode[] = [];
  const charW = font * 0.6;

  /** Rótulo alinhado à direita de x, ou à esquerda se não couber. */
  const label = (key: string, x: number, y: number, parts: [string, boolean][]) => {
    const w = parts.reduce((a, [t]) => a + t.length, 0) * charW;
    const style: CSSProperties = { position: "absolute", top: y, display: "flex", fontFamily: MONO, fontSize: font, color: colors.text, whiteSpace: "pre" };
    if (x - w < 0) style.left = Math.max(0, x - size); else style.right = width - x;
    return (
      <div key={key} style={style}>
        {parts.map(([t, strong], i) => (
          <span key={i} style={{ color: strong ? levels[4] : colors.text, fontWeight: strong ? 700 : 400 }}>{t}</span>
        ))}
      </div>
    );
  };

  if (stats.peakDay) {
    const p = pos(indexOf(stats.peakDay.date));
    const pad = Math.max(3, size * 0.28);
    const x = p.col * step, y = top + p.row * step;
    const stemTop = font * 1.2 + 4;
    marks.push(
      <div key="ring" style={{ position: "absolute", left: x - pad, top: y - pad, width: size + pad * 2, height: size + pad * 2, border: `2px solid ${colors.text}`, borderRadius: (size + pad * 2) * 0.28 }} />,
      <div key="stem" style={{ position: "absolute", left: x + size / 2 - 1, top: stemTop, width: 2, height: Math.max(0, y - pad - stemTop), background: colors.text }} />,
      label("peak", x + size, 0, [[`${stats.peakDay.count} commits`, true], [` em ${shortDate(stats.peakDay.date)}, o dia mais forte`, false]]),
    );
  }
  if (stats.longestStreak && stats.longestStreak.length > 1) {
    const a = pos(indexOf(stats.longestStreak.start)), b = pos(indexOf(stats.longestStreak.end));
    const bTop = top + gridH + Math.max(8, size * 0.6);
    const bH = Math.max(8, size * 0.6);
    const right = (b.col + 1) * step - gap;
    marks.push(
      <div key="bracket" style={{ position: "absolute", left: a.col * step, top: bTop, width: right - a.col * step, height: bH, borderLeft: `2px solid ${levels[4]}`, borderRight: `2px solid ${levels[4]}`, borderBottom: `2px solid ${levels[4]}` }} />,
      label("streak", right, bTop + bH + 8, [[`${stats.longestStreak.length} dias`, true], [" seguidos", false]]),
    );
  }

  return (
    <div style={{ position: "relative", display: "flex", width, height }}>
      <div style={{ position: "absolute", top, left: 0, display: "flex" }}>
        <Matrix rows={matrix} size={size} gap={gap} levels={levels} />
      </div>
      {marks}
    </div>
  );
}

/* ---------- textos ---------- */

function factsFor(stats: YearStats, max: number) {
  const out: { num: ReactNode; label: ReactNode }[] = [];
  const strong = (t: string) => <span style={{ color: colors.text, fontWeight: 500 }}>{t}</span>;
  if (stats.prsMerged > 0)
    out.push({ num: String(stats.prsMerged), label: <>PRs merged{stats.reviews > 0 ? <>, {strong(`+${stats.reviews} reviews`)}</> : null}</> });
  else if (stats.reviews > 0) out.push({ num: String(stats.reviews), label: "reviews de PRs" });
  if (stats.linesAdded > 0)
    out.push({
      num: <>{`+${compact(stats.linesAdded)}`}{stats.linesRemoved > 0 ? <span style={{ color: colors.textMuted }}>{` −${compact(stats.linesRemoved)}`}</span> : null}</>,
      label: "linhas na amostra",
    });
  if (stats.repos > 0) out.push({ num: String(stats.repos), label: stats.repos === 1 ? "repositório" : "repositórios" });
  if (stats.peakHour !== null) out.push({ num: `${stats.peakHour}h`, label: <>pico na amostra. {strong(capitalize(hourNickname(stats.peakHour)) + ".")}</> });
  return out.slice(0, max);
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function why(stats: YearStats): string {
  const parts: string[] = [];
  if (stats.favoriteWeekday !== null) parts.push(`${capitalize(WEEKDAYS_SHORT[stats.favoriteWeekday])} é o seu dia mais forte.`);
  if (stats.topMonth) parts.push(`${capitalize(MONTHS[stats.topMonth.month])}, o mês em que tudo compilou.`);
  return parts.join(" ");
}

function Legend({ stats, font, cell, gap, short, levels }: { stats: YearStats; font: number; cell: number; gap: number; short?: boolean; levels: CardPalette["levels"] }) {
  const abbr: Record<string, string> = { TypeScript: "TS", JavaScript: "JS" };
  return (
    <div style={{ display: "flex", gap, fontFamily: MONO, fontSize: font, color: colors.text }}>
      {stats.languages.map((l, i) => (
        <div key={l.name} style={{ display: "flex", alignItems: "center", gap: cell * 0.6, whiteSpace: "pre" }}>
          <div style={{ width: cell, height: cell, borderRadius: cell * 0.2, background: levels[4 - i] }} />
          <span>{short ? abbr[l.name] ?? l.name : l.name}</span>
          <span style={{ color: colors.textMuted }}>{` ${l.percent}%`}</span>
        </div>
      ))}
    </div>
  );
}

function Footer({ url, height, padX, urlSize, ctaSize, palette }: { url: string; height: number; padX: number; urlSize: number; ctaSize: number; palette: CardPalette }) {
  return (
    // Chamada e endereço empilhados à esquerda: lê-se "Gere o seu em" e logo abaixo onde.
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height, padding: `0 ${padX}px`, background: palette.levels[4], color: palette.onAccent, display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: Math.round(urlSize * 0.3) }}>
      <span style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: ctaSize, lineHeight: 1, letterSpacing: "-0.02em" }}>Gere o seu em</span>
      <span style={{ fontFamily: MONO, fontWeight: 700, fontSize: urlSize, lineHeight: 1 }}>{url}</span>
    </div>
  );
}

function pixelCell(value: number, maxWidth: number, ideal: number, gapRatio: number) {
  const cols = String(value).length * 6 - 1;
  const step = Math.min(ideal * (1 + gapRatio), maxWidth / cols);
  return { size: step / (1 + gapRatio), gap: (step / (1 + gapRatio)) * gapRatio };
}

/* ---------- formatos ---------- */

function Story({ stats, url, palette }: CardProps) {
  const { levels } = palette;
  const W = 1080, PAD = 80, inner = W - PAD * 2;
  const px = pixelCell(stats.commits, inner, 40, 0.175);
  const facts = factsFor(stats, 4);
  return (
    <div style={{ width: W, height: 1920, display: "flex", flexDirection: "column", position: "relative", background: colors.bg, color: colors.text, fontFamily: DISPLAY, padding: `72px ${PAD}px 0` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Matrix rows={logoRows} size={6} gap={1.5} levels={levels} />
          <span style={{ fontFamily: BRAND, fontSize: 40, fontWeight: 700, letterSpacing: "-0.04em" }}>recompiled</span>
        </div>
        <span style={{ fontFamily: MONO, fontSize: 30, color: colors.textMuted }}>@{stats.login}</span>
      </div>

      <div style={{ display: "flex", marginTop: 76 }}>
        <Matrix rows={pixelMatrix(stats.commits)} size={px.size} gap={px.gap} levels={levels} />
      </div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginTop: 32 }}>
        <span style={{ fontSize: 64, fontWeight: 700, letterSpacing: "-0.035em" }}>commits em {stats.year}</span>
        <div style={{ display: "flex", fontFamily: MONO, fontSize: 34, color: colors.textMuted, whiteSpace: "pre" }}>
          <span style={{ color: levels[4], fontWeight: 700 }}>{decimal(stats.perDay)}</span>
          <span> por dia</span>
        </div>
      </div>

      <div style={{ display: "flex", marginTop: 84, fontSize: 96, fontWeight: 700, lineHeight: 0.98, letterSpacing: "-0.045em" }}>{stats.archetype.title}.</div>
      <div style={{ display: "flex", marginTop: 26, fontSize: 34, lineHeight: 1.35, color: colors.textMuted, maxWidth: 800 }}>{why(stats)}</div>

      {stats.commits > 0 && (
        <div style={{ display: "flex", marginTop: 80 }}>
          <YearGrid stats={stats} size={14} width={inner} font={24} top={60} height={200} levels={levels} />
        </div>
      )}

      {stats.languages.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", marginTop: 68, gap: 18 }}>
          <Strip stats={stats} cols={50} rows={2} size={14} gap={(inner - 14 * 50) / 49} levels={levels} />
          <Legend stats={stats} font={24} cell={18} gap={34} levels={levels} />
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", marginTop: 56, rowGap: 30 }}>
        {facts.map((f, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", width: inner / 2, gap: 6 }}>
            <div style={{ display: "flex", fontFamily: MONO, fontWeight: 700, fontSize: 52, color: levels[4], letterSpacing: "-0.03em", lineHeight: 1, whiteSpace: "pre" }}>{f.num}</div>
            <div style={{ display: "flex", fontSize: 28, color: colors.textMuted, lineHeight: 1.25, whiteSpace: "pre" }}>{f.label}</div>
          </div>
        ))}
      </div>

      <Footer url={url} height={150} padX={PAD} urlSize={34} ctaSize={44} palette={palette} />
    </div>
  );
}

function Landscape({ stats, url, palette }: CardProps) {
  const { levels } = palette;
  const W = 1200, PAD = 56, inner = W - PAD * 2;
  const px = pixelCell(stats.commits, 340, 15, 0.2);
  const facts = factsFor(stats, 3);
  return (
    <div style={{ width: W, height: 630, display: "flex", flexDirection: "column", position: "relative", background: colors.bg, color: colors.text, fontFamily: DISPLAY, padding: `44px ${PAD}px 0` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Matrix rows={logoRows} size={3.5} gap={1} levels={levels} />
          <span style={{ fontFamily: BRAND, fontSize: 24, fontWeight: 700, letterSpacing: "-0.04em" }}>recompiled</span>
        </div>
        <span style={{ fontFamily: MONO, fontSize: 18, color: colors.textMuted }}>@{stats.login}</span>
      </div>

      <div style={{ display: "flex", gap: 40, marginTop: 34 }}>
        <Matrix rows={pixelMatrix(stats.commits)} size={px.size} gap={px.gap} levels={levels} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05 }}>commits em {stats.year}</span>
          <div style={{ display: "flex", fontFamily: MONO, fontSize: 18, color: colors.textMuted, marginTop: 8, whiteSpace: "pre" }}>
            <span style={{ color: levels[4], fontWeight: 700 }}>{decimal(stats.perDay)}</span>
            <span> por dia</span>
          </div>
          <div style={{ display: "flex", fontSize: 40, fontWeight: 700, lineHeight: 1, letterSpacing: "-0.04em", marginTop: 22 }}>{stats.archetype.title}.</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 330 }}>
          {facts.map((f, i) => (
            <div key={i} style={{ display: "flex", alignItems: "baseline", padding: "3px 0" }}>
              <div style={{ display: "flex", width: 148, fontFamily: MONO, fontWeight: 700, fontSize: 22, color: levels[4], whiteSpace: "pre" }}>{f.num}</div>
              <div style={{ display: "flex", fontSize: 15, color: colors.textMuted, whiteSpace: "pre" }}>{f.label}</div>
            </div>
          ))}
          {stats.languages.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 14, gap: 8 }}>
              <Strip stats={stats} cols={25} rows={1} size={10.2} gap={3} levels={levels} />
              <Legend stats={stats} font={13} cell={10} gap={12} short levels={levels} />
            </div>
          )}
        </div>
      </div>

      {stats.commits > 0 && (
        <div style={{ display: "flex", marginTop: 34 }}>
          <YearGrid stats={stats} size={14.5} width={inner} font={15} top={30} height={150} levels={levels} />
        </div>
      )}

      <Footer url={url} height={64} padX={PAD} urlSize={18} ctaSize={22} palette={palette} />
    </div>
  );
}

function PersonalityCard({ stats, url, palette, format }: CardProps & { format: CardFormat }) {
  const story = format === "story";
  const { width, height } = CARD_SIZE[format];
  const { levels, personalityLevels } = palette;
  const { id, title, tagline, reason } = stats.archetype;
  const pad = story ? 80 : 56;
  const footerHeight = story ? 150 : 64;
  const cell = story ? 34 : 16;

  return (
    <div style={{ display: "flex", flexDirection: "column", position: "relative", width, height, padding: `${story ? 72 : 38}px ${pad}px ${footerHeight}px`, background: colors.bg, color: colors.text, fontFamily: DISPLAY }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: story ? 20 : 14 }}>
          <Matrix rows={logoRows} size={story ? 6 : 3.5} gap={story ? 1.5 : 1} levels={levels} />
          <span style={{ fontFamily: BRAND, fontSize: story ? 40 : 24, fontWeight: 700, letterSpacing: "-0.04em" }}>recompiled</span>
        </div>
        <span style={{ fontFamily: MONO, fontSize: story ? 28 : 18, color: colors.textMuted }}>
          {`@${stats.login} · ${stats.year}`}
        </span>
      </div>

      <div style={{ display: "flex", flex: 1, flexDirection: story ? "column" : "row", alignItems: "center", justifyContent: "center", gap: story ? 74 : 58 }}>
        <div style={{ display: "flex", flexShrink: 0, padding: story ? 52 : 28, borderRadius: story ? 32 : 20, border: `2px solid ${levels[2]}`, background: colors.surface }}>
          <Matrix
            rows={personalityMatrix(id)} size={cell} gap={cell / 10} radius={0.14}
            levels={personalityLevels} glow={`0 0 ${cell * 0.16}px ${personalityLevels[4]}44`}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: story ? "center" : "flex-start", textAlign: story ? "center" : "left", gap: story ? 26 : 18, flexGrow: story ? 0 : 1 }}>
          <div style={{ display: "flex", fontFamily: MONO, fontSize: story ? 27 : 18, color: levels[4], letterSpacing: "0.06em" }}>MINHA PERSONALIDADE</div>
          <div style={{ display: "flex", fontSize: story ? 96 : 64, fontWeight: 700, lineHeight: 0.98, letterSpacing: "-0.045em" }}>{title}</div>
          <div style={{ display: "flex", fontSize: story ? 42 : 30, lineHeight: 1.15 }}>{tagline}</div>
          <div style={{ display: "flex", maxWidth: story ? 740 : 640, padding: story ? "18px 26px" : "10px 16px", border: `1px solid ${levels[2]}`, borderRadius: story ? 12 : 8, color: colors.textMuted, fontFamily: MONO, fontSize: story ? 27 : 19, lineHeight: 1.3 }}>
            {reason}
          </div>
        </div>
      </div>

      <Footer url={url} height={footerHeight} padX={pad} urlSize={story ? 34 : 18} ctaSize={story ? 44 : 22} palette={palette} />
    </div>
  );
}

function RoastCard({ stats, url, palette, format }: CardProps & { format: CardFormat }) {
  const roast = roastFor(stats);
  if (!roast) return null;

  const story = format === "story";
  const { width, height } = CARD_SIZE[format];
  const { levels } = palette;
  const pad = story ? 80 : 56;
  const footer = story ? 150 : 64;

  return (
    <div style={{ display: "flex", flexDirection: "column", position: "relative", width, height, padding: `${story ? 72 : 38}px ${pad}px ${footer}px`, background: colors.bg, color: colors.text, fontFamily: DISPLAY }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: story ? 20 : 14 }}>
          <Matrix rows={logoRows} size={story ? 6 : 3.5} gap={story ? 1.5 : 1} levels={levels} />
          <span style={{ fontFamily: BRAND, fontSize: story ? 40 : 24, fontWeight: 700, letterSpacing: "-0.04em" }}>recompiled</span>
        </div>
        <span style={{ fontFamily: MONO, fontSize: story ? 28 : 18, color: colors.textMuted }}>
          {`@${stats.login} · ${stats.year}`}
        </span>
      </div>

      <div style={{ display: "flex", flex: 1, justifyContent: "center", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ display: "flex", alignItems: "center", gap: story ? 18 : 12, fontFamily: MONO, fontSize: story ? 30 : 20, letterSpacing: "0.06em", color: levels[4] }}>
          <Matrix rows={[[2, 3], [3, 4]]} size={story ? 15 : 8} gap={story ? 4 : 2} levels={levels} />
          MODO ROAST
        </div>
        <div style={{ display: "flex", marginTop: story ? 62 : 24, paddingLeft: story ? 38 : 24, borderLeft: `solid ${story ? 8 : 5}px ${levels[4]}`, fontSize: story ? 91 : 62, fontWeight: 700, lineHeight: 1.02, letterSpacing: "-0.045em" }}>
          {roast.joke}
        </div>
        <div style={{ display: "flex", marginTop: story ? 48 : 28, padding: story ? "20px 28px" : "12px 18px", borderRadius: 10, background: colors.surface, fontFamily: MONO, fontSize: story ? 31 : 22, lineHeight: 1.3, color: colors.textMuted }}>
          {roast.fact}
        </div>
      </div>
      <Footer url={url} height={footer} padX={pad} urlSize={story ? 34 : 18} ctaSize={story ? 44 : 22} palette={palette} />
    </div>
  );
}

export function ShareCard({ format, variant, ...props }: CardProps & { format: CardFormat; variant?: CardVariant }) {
  if (variant === "personality") return <PersonalityCard {...props} format={format} />;
  if (variant === "roast" && props.stats.commits > 0) return <RoastCard {...props} format={format} />;
  return format === "story" ? <Story {...props} /> : <Landscape {...props} />;
}
