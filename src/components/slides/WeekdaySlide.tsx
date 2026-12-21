import { Cells } from "@/components/ui/Cells";
import { WEEKDAYS_SHORT, WEEKDAY_LETTERS } from "@/lib/stats/labels";
import { SlideFrame, barMatrix, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function WeekdaySlide({ stats }: SlideProps) {
  const fav = stats.favoriteWeekday!;
  const name = WEEKDAYS_SHORT[fav];
  const total = stats.weekdays.reduce((a, b) => a + b, 0);
  const share = Math.round((stats.weekdays[fav] / total) * 100);
  return (
    <SlideFrame theme="accent" label={`Dia favorito: ${name}`}>
      <p className={s.lead}>O seu dia da semana</p>
      <h2 className={s.title} style={{ fontSize: "16cqw", marginTop: "4cqw" }}>
        {name.charAt(0).toUpperCase() + name.slice(1)}.
      </h2>
      <div className={s.spacer} />
      <div className={s.bars}>
        <Cells matrix={barMatrix(stats.weekdays, 9, fav)} size="8.6cqw" gap="2.2cqw" animate stagger={12} />
        <div className={s.axis} style={{ "--cols": 7, "--size": "8.6cqw", "--gap": "2.2cqw" } as React.CSSProperties}>
          {WEEKDAY_LETTERS.map((l, i) => (
            <span key={i} className={i === fav ? s.on : undefined}>
              {l}
            </span>
          ))}
        </div>
      </div>
      <p className={s.lead} style={{ marginTop: "7cqw" }}>
        <b>{share}%</b> dos commits com dia registrado caíram numa {name}.
      </p>
    </SlideFrame>
  );
}
