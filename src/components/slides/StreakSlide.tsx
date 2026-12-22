import { Cells } from "@/components/ui/Cells";
import { shortDate } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import { SpeedStripes } from "./Backdrops";
import s from "./slides.module.css";

export function StreakSlide({ stats }: SlideProps) {
  const streak = stats.longestStreak!;
  const shown = Math.min(streak.length, 100);
  const cols = Math.min(shown, 10);
  const rows = Math.ceil(shown / cols);
  const matrix = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (r * cols + c < shown ? 4 : -1)));
  return (
    <SlideFrame theme="accent" label={`Maior sequência: ${streak.length} dias`} backdrop={<SpeedStripes />}>
      <p className={s.lead}>Sua maior sequência</p>
      <div className={s.huge} style={{ marginTop: "6cqw" }}>
        {streak.length}
      </div>
      <h2 className={s.title}>dias seguidos.</h2>
      <div className={s.spacer} />
      <Cells matrix={matrix} size="6.6cqw" gap="1.9cqw" animate stagger={40} />
      <p className={s.lead} style={{ marginTop: "6cqw" }}>
        De <b>{shortDate(streak.start)}</b> a <b>{shortDate(streak.end)}</b>, sem nenhum dia em branco.
      </p>
    </SlideFrame>
  );
}
