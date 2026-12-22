import { SlideFrame, type SlideProps } from "./Slide";
import { WaitingCursor } from "./Backdrops";
import s from "./slides.module.css";

export function EmptySlide({ stats }: SlideProps) {
  return (
    <SlideFrame theme="deep" label="Sem commits" backdrop={<WaitingCursor />}>
      <div className={s.spacer} />
      <h2 className={s.title}>Nenhum commit público em {stats.year}, ainda.</h2>
      <p className={s.lead} style={{ marginTop: "6cqw" }}>
        Se o seu código mora em repositórios privados, entre com o GitHub para incluir esses commits na sua retrospectiva.
      </p>
      <div className={s.spacer} />
    </SlideFrame>
  );
}
