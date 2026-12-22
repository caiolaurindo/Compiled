import type { CSSProperties } from "react";
import { Cells, PixelNumber } from "@/components/ui/Cells";
import { personalityMatrix } from "@/lib/cells/personalities";
import { SlideFrame, type SlideContext, type SlideProps } from "./Slide";
import { Sunburst } from "./Backdrops";
import s from "./slides.module.css";

const confetti = [
  [-74, -44, -140], [-65, -67, 110], [-56, -31, -115], [-46, -69, 130],
  [-28, -81, -90], [-10, -75, 105], [14, -82, 100], [33, -71, -150],
  [48, -65, 95], [60, -43, -90], [71, -57, 140], [77, -25, 120],
  [-76, 8, 90], [-64, 38, -130], [-46, 61, 110], [-23, 74, -95],
  [25, 69, 125], [49, 57, -110], [66, 38, 150], [77, 12, -100],
];

interface Props extends SlideProps {
  onShare: () => void;
  countdown?: SlideContext["countdown"];
}

export function ArchetypeSlide({ stats, onShare, countdown }: Props) {
  const { id, title, tagline, reason } = stats.archetype;

  if (countdown) {
    return (
      <SlideFrame theme="neon" className={`${s.arch} ${s.archCountdown}`} label="Revelação da personalidade" texture>
        <h2 className={s.archLabel}>Seu arquétipo em…</h2>
        <div
          key={countdown.seconds}
          className={s.archCountdownDigit}
          style={{ animationPlayState: countdown.paused ? "paused" : "running" }}
          role="timer"
          aria-label={`${countdown.seconds} s para a revelação`}
        >
          <div aria-hidden="true">
            <PixelNumber value={countdown.seconds} size="min(7cqw, 4cqh)" gap="1cqw" />
          </div>
        </div>
      </SlideFrame>
    );
  }

  return (
    <SlideFrame theme="neon" className={s.arch} label="Sua personalidade" backdrop={<Sunburst />} texture>
      <div className={s.archPortrait}>
        <Cells matrix={personalityMatrix(id)} size="var(--art-cell)" gap="var(--art-gap)" animate stagger={2} />
        <div className={s.confetti} aria-hidden="true">
          {confetti.map(([x, y, spin], index) => (
            <i key={index} style={{ "--x": x, "--y": y, "--spin": spin, "--delay": index % 4 } as CSSProperties} />
          ))}
        </div>
      </div>

      <div className={s.archCopy}>
        <p className={s.archLabel}>Sua personalidade</p>
        <h2 className={s.archTitle}>{title}</h2>
        <p className={s.archTagline}>{tagline}</p>
      </div>
      <p className={s.archReason}>{reason}</p>
      <button type="button" className={`${s.button} ${s.archShare}`} onClick={onShare}>
        Compartilhar personalidade
      </button>
    </SlideFrame>
  );
}
