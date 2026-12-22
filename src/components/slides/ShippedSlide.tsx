import { compact } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import { DiffScroll } from "./Backdrops";
import s from "./slides.module.css";

export function hasShipped(st: SlideProps["stats"]) {
  return st.prsMerged > 0 || st.reviews > 0 || st.linesAdded > 0 || st.repos > 0;
}

export function ShippedSlide({ stats }: SlideProps) {
  return (
    <SlideFrame theme="dark" label="O que foi pro ar" backdrop={<DiffScroll />}>
      <h2 className={s.title}>O que foi pro ar.</h2>
      <div className={s.spacer} />
      <ul className={s.facts}>
        {stats.prsMerged > 0 && (
          <li>
            <b className={s.num}>{stats.prsMerged}</b>
            <span>{stats.prsMerged === 1 ? "PR merged" : "PRs merged"}{stats.reviews > 0 ? `, e mais ${stats.reviews} ${stats.reviews === 1 ? "review" : "reviews"} no código dos outros` : ""}</span>
          </li>
        )}
        {stats.prsMerged === 0 && stats.reviews > 0 && (
          <li>
            <b className={s.num}>{stats.reviews}</b>
            <span>reviews no código dos outros</span>
          </li>
        )}
        {stats.linesAdded > 0 && (
          <li>
            <b className={s.num}>
              +{compact(stats.linesAdded)}
              {stats.linesRemoved > 0 && <s> −{compact(stats.linesRemoved)}</s>}
            </b>
            <span>linhas escritas e apagadas na amostra</span>
          </li>
        )}
        {stats.repos > 0 && (
          <li>
            <b className={s.num}>{stats.repos}</b>
            <span>{stats.repos === 1 ? "repositório com commits seus" : "repositórios com commits seus"}</span>
          </li>
        )}
      </ul>
    </SlideFrame>
  );
}
