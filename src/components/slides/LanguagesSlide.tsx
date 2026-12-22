import { Cells } from "@/components/ui/Cells";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function LanguagesSlide({ stats }: SlideProps) {
  const top = stats.languages[0];
  const flat: number[] = [];
  stats.languages.forEach((l, i) => { for (let j = 0; j < l.percent; j++) flat.push(4 - i); });
  while (flat.length < 100) flat.push(0);
  const matrix = Array.from({ length: 10 }, (_, r) => flat.slice(r * 10, r * 10 + 10));
  return (
    <SlideFrame theme="deep" label={`Linguagem principal: ${top.name}`}>
      <p className={s.lead}>A linguagem do seu ano</p>
      <h2 className={s.title} style={{ marginTop: "4cqw" }}>{top.name}.</h2>
      <div className={s.spacer} />
      <div className={s.chartPanel}>
        <Cells matrix={matrix} size="6.4cqw" gap="1.4cqw" animate stagger={7} label="Cada quadradinho é 1% dos commits" />
        <ul className={s.legend}>
          {stats.languages.map((l, i) => (
            <li key={l.name}>
              <i style={{ background: `var(--cell-${4 - i}, var(--level-${4 - i}))` }} />
              {l.name}
              <span className={s.pct}>{l.percent}%</span>
            </li>
          ))}
        </ul>
      </div>
    </SlideFrame>
  );
}
