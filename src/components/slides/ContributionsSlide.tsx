import { Cells, PixelNumber } from "@/components/ui/Cells";
import { yearLayout } from "@/lib/cells/year";
import { integer } from "@/lib/stats/labels";
import type { YearStats } from "@/types/stats";
import { SlideFrame } from "./Slide";
import s from "./slides.module.css";

interface Props {
  year: number;
  contributions: NonNullable<YearStats["contributions"]>;
}

export function ContributionsSlide({ year, contributions }: Props) {
  const { total, restricted, calendar } = contributions;
  const { weeks, levelAt } = yearLayout(calendar);
  const matrix = Array.from({ length: 7 }, (_, day) =>
    Array.from({ length: weeks }, (_, week) => levelAt(week, day) ?? -1),
  );
  const numberStep = `min(${85 / (String(total).length * 6 - 1)}cqw, 7cqw)`;
  const calendarStep = `calc(85cqw / ${weeks})`;

  return (
    <SlideFrame theme="dark" className={s.contributions} label={`Contribuições em ${year}`}>
      <div className={s.spacer} />
      <p className={s.lead}>Em {year}, o GitHub registrou</p>
      <PixelNumber value={total} size={`calc(${numberStep} * 0.84)`} gap={`calc(${numberStep} * 0.16)`} animate />
      <h2 className={s.title}>{total === 1 ? "contribuição." : "contribuições."}</h2>
      <Cells matrix={matrix} size={`calc(${calendarStep} * 0.8)`} gap={`calc(${calendarStep} * 0.2)`} label="Calendário de contribuições do ano" animate stagger={2} />
      <p className={s.lead}>
        O calendário inclui commits, pull requests, issues e reviews.
      </p>
      {restricted > 0 && (
        <p className={s.hint}>
          {restricted === 1 ? "1 contribuição sem detalhes públicos." : `${integer(restricted)} contribuições sem detalhes públicos.`}
        </p>
      )}
      <div className={s.spacer} />
    </SlideFrame>
  );
}
