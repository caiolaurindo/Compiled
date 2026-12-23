import { CommitCounter } from "./CommitCounter";
import { decimal, integer } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function CommitsSlide({ stats, still }: SlideProps & { still?: boolean }) {
  return (
    <SlideFrame theme="dark" label={`${integer(stats.commits)} commits em ${stats.year}`}>
      <div className={s.spacer} />
      <p className={s.lead}>Em {stats.year}, você fez</p>
      <div style={{ marginTop: "8cqw" }}>
        <CommitCounter value={stats.commits} still={still} />
      </div>
      <h2 className={s.title} style={{ marginTop: "6cqw" }}>
        commits.
      </h2>
      <p className={s.lead} style={{ marginTop: "5cqw" }}>
        Uma média de <b className={s.num}>{decimal(stats.perDay)}</b> por dia no período.
      </p>
      <div className={s.spacer} />
    </SlideFrame>
  );
}
