import { Logo } from "@/components/ui/Cells";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function IntroSlide({ stats }: SlideProps) {
  return (
    <SlideFrame theme="dark" className={s.intro} label="Abertura">
      <Logo size="4cqw" gap="0.8cqw" animate />
      <h1 className={s.introTitle}>
        Seu {stats.year},<br />
        compilado.
      </h1>
      <p className={s.lead}>
        A retrospectiva de <b>@{stats.login}</b> em commits, linguagens e horários.
      </p>
      <p className={s.hint}>toque para avançar</p>
    </SlideFrame>
  );
}
