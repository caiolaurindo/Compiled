import { Cells } from "@/components/ui/Cells";
import { hourNickname } from "@/lib/stats/labels";
import { SlideFrame, barMatrix, type SlideProps } from "./Slide";
import { ClockDial } from "./Backdrops";
import s from "./slides.module.css";

export function HourSlide({ stats }: SlideProps) {
  const hour = stats.peakHour!;
  const nick = hourNickname(hour);
  return (
    <SlideFrame theme="dark" label={`Horário de pico: ${hour}h`} backdrop={<ClockDial hour={hour} />}>
      <p className={s.lead}>Seu horário de pico na amostra</p>
      <div className={s.huge} style={{ marginTop: "6cqw" }}>
        {hour}h
      </div>
      <h2 className={s.title}>{nick === "coruja" ? "Coruja assumida." : nick.charAt(0).toUpperCase() + nick.slice(1) + "."}</h2>
      <div className={s.spacer} />
      <div className={s.bars}>
        {/* Com 24 colunas, as células vazias viram um bloco que esconde as barras: só as cheias aparecem. */}
        <Cells matrix={barMatrix(stats.hours, 10, hour).map(row => row.map(level => level || -1))} size="2.7cqw" gap="0.85cqw" animate stagger={4} />
        <div className={s.axis} style={{ "--cols": 4, "--size": "21.3cqw", "--gap": "0cqw", textAlign: "left" } as React.CSSProperties}>
          <span>0h</span>
          <span>6h</span>
          <span>12h</span>
          <span>18h</span>
        </div>
      </div>
      <p className={s.lead} style={{ marginTop: "7cqw" }}>
        {nick === "coruja" ? "Quando o resto do mundo desliga, seu editor liga." : "É nessa hora que o código sai de verdade."}
      </p>
    </SlideFrame>
  );
}
