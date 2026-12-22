import { integer } from "@/lib/stats/labels";
import { SlideFrame, type SlideProps } from "./Slide";
import { BranchGraph, NightSky, Sunset } from "./Backdrops";
import s from "./slides.module.css";

export function MidnightSlide({ stats }: SlideProps) {
  const { midnightCommits, sampledCommits } = stats.highlights;
  return (
    <SlideFrame theme="deep" className={s.highlightStory} label="Commits de madrugada" backdrop={<NightSky />} texture>
      <p className={s.lead}>Entre 0h e 6h, no fuso da retrospectiva</p>
      <p className={s.highlightNumber}>{integer(midnightCommits)}</p>
      <h2 className={s.title}>{midnightCommits === 1 ? "commit de madrugada." : "commits de madrugada."}</h2>
      <p className={s.hint}>De {integer(sampledCommits)} commits da amostra.</p>
    </SlideFrame>
  );
}

export function FavoriteProjectSlide({ stats }: SlideProps) {
  const project = stats.highlights.favoriteProject;
  if (!project) return null;
  return (
    <SlideFrame theme="dark" className={s.highlightStory} label="Projeto público com mais commits" backdrop={<BranchGraph />}>
      <p className={s.lead}>Seu projeto público com mais commits na coleta</p>
      <h2 className={`${s.title} ${s.projectName}`}>{project.name}</h2>
      <p className={s.highlightNumber}>{integer(project.commits)}</p>
      <p className={s.lead}>{project.commits === 1 ? "commit no ano." : "commits no ano."}</p>
    </SlideFrame>
  );
}

export function FridaySlide({ stats }: SlideProps) {
  const { fridayCommits, detailedCommits } = stats.highlights;
  const share = Math.round(fridayCommits / detailedCommits * 100);
  return (
    <SlideFrame theme="accent" className={s.highlightStory} label="Commits às sextas" backdrop={<Sunset />}>
      <p className={s.lead}>Quando chegava a sexta</p>
      <p className={s.highlightNumber}>{integer(fridayCommits)}</p>
      <h2 className={s.title}>{fridayCommits === 1 ? "commit na sexta." : "commits às sextas."}</h2>
      <p className={s.hint}>{share}% dos commits com dia registrado.</p>
    </SlideFrame>
  );
}
