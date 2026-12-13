import { Fragment } from "react";
import { Logo } from "@/components/ui/Cells";
import { SlideFrame, type SlideProps } from "./Slide";
import s from "./slides.module.css";

export function ArchetypeSlide({ stats }: SlideProps) {
  return (
    <SlideFrame theme="neon" className={s.arch} label={`Arquétipo: ${stats.archetype.title}`}>
      <div style={{ marginBottom: "auto" }}>
        <Logo size="3.4cqw" gap="0.7cqw" animate />
      </div>
      <p className={s.lead}>Compilando tudo isso, você é</p>
      <h2 className={s.archTitle} style={{ marginTop: "5cqw" }}>
        {/* Palavras com hífen (segunda-feira) não quebram no meio. */}
        {`${stats.archetype.title}.`.split(" ").map((w, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            <span style={{ whiteSpace: "nowrap" }}>{w}</span>
          </Fragment>
        ))}
      </h2>
      <p className={s.lead} style={{ marginTop: "7cqw" }}>{stats.archetype.reason}</p>
    </SlideFrame>
  );
}
