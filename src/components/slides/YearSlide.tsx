import type { CSSProperties } from "react";
import { Cells } from "@/components/ui/Cells";
import { yearLayout } from "@/lib/cells/year";
import { MONTHS_SHORT, shortDate } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import { CornerGlow } from "./Backdrops";
import s from "./slides.module.css";

/** O ano inteiro em pé: uma linha por semana, de segunda a domingo. */
export function YearSlide({ stats }: SlideProps) {
  const { weeks, pos, levelAt, indexOf } = yearLayout(stats.calendar);
  const matrix = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => levelAt(w, d) ?? -1));
  const at = (week: number) => `calc(var(--step) * ${week})`;
  const mid = (week: number) => `calc(var(--step) * ${week + 0.4})`;
  const right = "calc(11cqw + var(--step) * 7 + 2cqw)";

  const peakWeek = stats.peakDay ? pos(indexOf(stats.peakDay.date)).col : null;
  const streak = stats.longestStreak && stats.longestStreak.length > 1 ? stats.longestStreak : null;
  const sA = streak ? pos(indexOf(streak.start)).col : 0;
  const sB = streak ? pos(indexOf(streak.end)).col : 0;
  // Se o rótulo da sequência cair em cima do pico, empurra para baixo.
  let streakLabelWeek = sB;
  if (peakWeek !== null && Math.abs(streakLabelWeek - peakWeek) < 4) streakLabelWeek = peakWeek + 4;

  return (
    <SlideFrame theme="dark" label="Seu ano, dia a dia" backdrop={<CornerGlow />} texture>
      <h2 className={s.title}>Seu ano, dia a dia.</h2>
      <div className={s.yearWrap}>
        {MONTHS_SHORT.map((m, i) => {
          const idx = indexOf(`${stats.year}-${String(i + 1).padStart(2, "0")}-01`);
          if (idx < 0) return null;
          return (
            <span key={m} className={`${s.month} ${stats.topMonth?.month === i ? s.monthTop : ""}`} style={{ top: at(pos(idx).col) }}>
              {m}
            </span>
          );
        })}
        <Cells matrix={matrix} size="calc(var(--step) * 0.8)" gap="calc(var(--step) * 0.2)" className={s.yearGrid} animate fillByRow stagger={3} label="Grid de commits do ano" />
        {streak && (
          <>
            <div className={s.bracket} style={{ left: right, top: at(sA), height: `calc(var(--step) * ${sB - sA + 1})` } as CSSProperties} />
            <div className={s.ann} style={{ left: `calc(${right} + 4cqw)`, top: mid(streakLabelWeek) }}>
              <span>
                <b>{streak.length} dias</b> seguidos
              </span>
            </div>
          </>
        )}
        {stats.peakDay && peakWeek !== null && (
          <div className={s.ann} style={{ left: right, top: mid(peakWeek) }}>
            <span className={s.annLine} />
            <span>
              <b>{stats.peakDay.count} commits</b> em {shortDate(stats.peakDay.date)}
            </span>
          </div>
        )}
      </div>
    </SlideFrame>
  );
}
