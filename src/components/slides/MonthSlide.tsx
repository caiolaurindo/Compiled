import { Cells } from "@/components/ui/Cells";
import { MONTHS, MONTHS_SHORT, shortDate } from "@/lib/stats/labels";
import { SlideFrame, barMatrix, type SlideProps } from "./Slide";
import { Spotlight } from "./Backdrops";
import s from "./slides.module.css";

export function MonthSlide({ stats }: SlideProps) {
  const top = stats.topMonth!;
  const months = Array(12).fill(0);
  for (const d of stats.calendar) months[Number(d.date.slice(5, 7)) - 1] += d.count;
  const name = MONTHS[top.month];
  return (
    <SlideFrame theme="deep" label={`Mês mais forte: ${name}`} backdrop={<Spotlight month={top.month} />}>
      <p className={s.lead}>O mês em que tudo compilou</p>
      <h2 className={s.title} style={{ fontSize: "16cqw", marginTop: "4cqw" }}>
        {name.charAt(0).toUpperCase() + name.slice(1)}.
      </h2>
      <div className={s.spacer} />
      <div className={`${s.bars} ${s.chartPanel}`}>
        <Cells matrix={barMatrix(months, 12, top.month)} size="4.9cqw" gap="1.8cqw" animate stagger={10} />
        <div className={s.axis} style={{ "--cols": 12, "--size": "4.9cqw", "--gap": "1.8cqw", fontSize: "2.4cqw" } as React.CSSProperties}>
          {MONTHS_SHORT.map((m, i) => (
            <span key={m} className={i === top.month ? s.on : undefined}>{m}</span>
          ))}
        </div>
      </div>
      <p className={s.lead} style={{ marginTop: "7cqw" }}>
        <b>{top.count} commits</b> no mês
        {stats.peakDay && Number(stats.peakDay.date.slice(5, 7)) - 1 === top.month ? (
          <>, com o pico do ano em <b>{shortDate(stats.peakDay.date)}</b>: {stats.peakDay.count} commits num dia só.</>
        ) : "."}
      </p>
    </SlideFrame>
  );
}
