import { PixelNumber } from "@/components/ui/Cells";
import { decimal, integer } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function CommitsSlide({ stats }: SlideProps) {
  const cols = String(stats.commits).length * 6 - 1;
  const step = `min(${85 / cols}cqw, 7cqw)`;
  return (
    <SlideFrame theme="dark" label={`${integer(stats.commits)} commits em ${stats.year}`}>
      <div className={s.spacer} />
      <p className={s.lead}>Em {stats.year}, você fez</p>
      <div style={{ marginTop: "8cqw" }}>
        <PixelNumber value={stats.commits} size={`calc(${step} * 0.84)`} gap={`calc(${step} * 0.16)`} animate />
      </div>
      <h2 className={s.title} style={{ marginTop: "6cqw" }}>
        commits.
      </h2>
      <p className={s.lead} style={{ marginTop: "5cqw" }}>
        Uma média de <b className={s.num}>{decimal(stats.perDay)}</b> por dia, do primeiro ao último dia do ano.
      </p>
      <div className={s.spacer} />
    </SlideFrame>
  );
}
