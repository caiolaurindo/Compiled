import type { YearStats } from "@/types/stats";
import { integer } from "./labels";

export function roastFor(stats: YearStats) {
  const { commits, highlights, longestStreak, peakHour } = stats;
  if (commits <= 0) return null;

  if (highlights.midnightCommits >= 5 && peakHour !== null && peakHour < 6) {
    return {
      joke: "Seu expediente começa quando a cidade apaga as luzes.",
      fact: `${integer(highlights.midnightCommits)} commits entre 0h e 5h59 na amostra`,
    };
  }
  if (longestStreak && longestStreak.length >= 7) {
    return {
      joke: "O calendário pediu folga. Você abriu mais um dia de expediente.",
      fact: `${integer(longestStreak.length)} dias seguidos com commits registrados`,
    };
  }
  if (highlights.fridayCommits >= 5 && stats.favoriteWeekday === 4) {
    return {
      joke: "Sextou. O seu Git recebeu o aviso de que era dia útil.",
      fact: `${integer(highlights.fridayCommits)} commits registrados às sextas, seu dia mais ativo`,
    };
  }
  return commits === 1
    ? { joke: "O Git esperou o ano inteiro pelo seu episódio especial.", fact: "1 commit no ano" }
    : { joke: "O Git pediu uma mensagem curta. Ganhou uma antologia.", fact: `${integer(commits)} commits no ano` };
}
