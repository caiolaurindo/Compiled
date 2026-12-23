import type { YearStats } from "@/types/stats";
import type { SlideDef } from "./Slide";
import { IntroSlide } from "./IntroSlide";
import { CommitsSlide } from "./CommitsSlide";
import { ContributionsSlide } from "./ContributionsSlide";
import { YearSlide } from "./YearSlide";
import { StreakSlide } from "./StreakSlide";
import { WeekdaySlide } from "./WeekdaySlide";
import { HourSlide } from "./HourSlide";
import { LanguagesSlide } from "./LanguagesSlide";
import { ShippedSlide, hasShipped } from "./ShippedSlide";
import { MonthSlide } from "./MonthSlide";
import { ArchetypeSlide } from "./ArchetypeSlide";
import { EmptySlide } from "./EmptySlide";
import { MemeSlide } from "./MemeSlide";
import type { ProfileMeme } from "@/lib/stats/meme";
import { FavoriteProjectSlide, FridaySlide, MidnightSlide } from "./CommitHighlights";

export type { SlideDef, SlideContext } from "./Slide";
export { ShareSlide } from "./ShareSlide";

/**
 * A sequência de telas. Só entra o que tem número positivo para mostrar:
 * nada de "0 issues". A tela de compartilhar é adicionada pelo player.
 */
export function buildSlides(stats: YearStats, meme: ProfileMeme | null): SlideDef[] {
  const contributions = stats.contributions;
  const list: (SlideDef | false)[] = [
    { id: "intro", label: "Abertura", theme: "dark", render: st => <IntroSlide stats={st} /> },
    !!contributions && contributions.total > 0 && {
      id: "contributions", label: "Contribuições", theme: "dark", duration: 8000,
      render: st => <ContributionsSlide year={st.year} contributions={contributions} />,
    },
    stats.commits === 0 && !contributions?.total && { id: "empty", label: "Ano sem commits", theme: "deep", render: st => <EmptySlide stats={st} />, duration: null },
    stats.commits > 0 && { id: "commits", label: "Commits", theme: "dark", render: (st, ctx) => <CommitsSlide stats={st} still={ctx.still} /> },
    stats.commits > 0 && { id: "year", label: "O ano em células", theme: "dark", render: st => <YearSlide stats={st} />, duration: 8000 },
    !!stats.longestStreak && stats.longestStreak.length > 1 && { id: "streak", label: "Sequência", theme: "accent", render: st => <StreakSlide stats={st} /> },
    stats.favoriteWeekday !== null && { id: "weekday", label: "Dia favorito", theme: "accent", render: st => <WeekdaySlide stats={st} /> },
    stats.peakHour !== null && { id: "hour", label: "Horário de pico", theme: "dark", render: st => <HourSlide stats={st} /> },
    stats.highlights.midnightCommits > 0 && { id: "midnight", label: "Madrugadas", theme: "deep", render: st => <MidnightSlide stats={st} /> },
    stats.highlights.fridayCommits > 0 && { id: "friday", label: "Sextas", theme: "accent", render: st => <FridaySlide stats={st} /> },
    stats.languages.length > 0 && { id: "languages", label: "Linguagens", theme: "deep", render: st => <LanguagesSlide stats={st} /> },
    !!stats.highlights.favoriteProject && { id: "project", label: "Projeto favorito", theme: "dark", render: st => <FavoriteProjectSlide stats={st} /> },
    hasShipped(stats) && { id: "shipped", label: "Entregas", theme: "dark", render: st => <ShippedSlide stats={st} /> },
    !!stats.topMonth && { id: "month", label: "Mês top", theme: "deep", render: st => <MonthSlide stats={st} /> },
    stats.commits > 0 && {
      id: "archetype", label: "Personalidade", theme: "neon", duration: 10000, countdownSeconds: 3,
      render: (st, ctx) => <ArchetypeSlide stats={st} onShare={ctx.sharePersonality} countdown={ctx.countdown} />,
    },
    !!meme && {
      id: "meme", label: "Meme do ano", theme: "dark", duration: 9000, audio: meme.audio,
      render: (st, ctx) => <MemeSlide stats={st} meme={meme} onPlay={ctx.playMeme} />,
    },
  ];
  return list.filter((x): x is SlideDef => !!x);
}
