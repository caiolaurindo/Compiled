import type { YearStats } from "@/types/stats";
import { MONTHS, integer, shortDate } from "./labels";

export interface Roast {
  joke: string;
  /** O dado que sustenta a piada, mostrado logo abaixo dela. */
  fact: string;
}

/** Cada regra devolve a piada quando os dados sustentam o recorte. Vale a primeira da lista. */
const RULES: ((stats: YearStats) => Roast | null)[] = [
  ({ highlights, peakHour }) =>
    highlights.midnightCommits >= 5 && peakHour !== null && peakHour < 6
      ? {
          joke: "Seu expediente começa quando a cidade apaga as luzes.",
          fact: `${integer(highlights.midnightCommits)} commits entre 0h e 5h59 na amostra`,
        }
      : null,

  ({ peakDay, perDay }) =>
    peakDay && peakDay.count >= 40 && peakDay.count >= perDay * 10
      ? {
          joke: "Num só dia você fez o trabalho de um mês. O resto do ano agradece.",
          fact: `${integer(peakDay.count)} commits em ${shortDate(peakDay.date)}`,
        }
      : null,

  ({ linesAdded, linesRemoved }) =>
    linesRemoved > linesAdded && linesRemoved >= 1000
      ? {
          joke: "Você apagou mais código do que escreveu. O melhor PR é o que deleta.",
          fact: `${integer(linesRemoved)} linhas removidas e ${integer(linesAdded)} adicionadas na amostra`,
        }
      : null,

  ({ weekdays, commits }) => {
    const weekend = weekdays[5] + weekdays[6];
    const total = weekdays.reduce((a, b) => a + b, 0);
    return weekend >= 20 && total > 0 && weekend / total >= 0.4
      ? {
          joke: "Sábado e domingo também são dias úteis, segundo o seu Git.",
          fact: `${Math.round((weekend / total) * 100)}% dos ${integer(commits)} commits caíram no fim de semana`,
        }
      : null;
  },

  ({ highlights, favoriteWeekday }) =>
    highlights.fridayCommits >= 5 && favoriteWeekday === 4
      ? {
          joke: "Sextou. O seu Git recebeu o aviso de que era dia útil.",
          fact: `${integer(highlights.fridayCommits)} commits registrados às sextas, seu dia mais ativo`,
        }
      : null,

  ({ reviews, prsMerged }) =>
    reviews >= 15 && reviews >= prsMerged * 3
      ? {
          joke: "Você lê mais código dos outros do que escreve o seu. Sorte do time.",
          fact: `${integer(reviews)} revisões de PR · ${integer(prsMerged)} PRs mesclados`,
        }
      : null,

  ({ topMonth, commits }) =>
    topMonth && commits >= 50 && topMonth.count / commits >= 0.4
      ? {
          joke: "Teve um mês em que você foi outra pessoa.",
          fact: `${Math.round((topMonth.count / commits) * 100)}% dos commits do ano em ${MONTHS[topMonth.month]}`,
        }
      : null,

  ({ repos }) =>
    repos >= 15
      ? {
          joke: "Ninguém sabe quantos projetos você tem. Nem você.",
          fact: `Commits em ${integer(repos)} repositórios`,
        }
      : null,

  ({ archetype }) =>
    archetype.id === "polyglot"
      ? {
          joke: "No currículo está escrito “várias linguagens”. O Git confirma.",
          fact: archetype.reason,
        }
      : null,

  ({ peakHour }) =>
    peakHour !== null && peakHour >= 5 && peakHour < 9
      ? {
          joke: "Seu primeiro commit sai antes do primeiro café.",
          fact: `Pico de commits às ${peakHour}h na amostra`,
        }
      : null,

  ({ peakHour }) =>
    peakHour === 12
      ? {
          joke: "O horário de almoço virou horário de deploy.",
          fact: "Pico de commits ao meio-dia na amostra",
        }
      : null,

  ({ longestStreak }) =>
    longestStreak && longestStreak.length >= 7
      ? {
          joke: "O calendário pediu folga. Você abriu mais um dia de expediente.",
          fact: `${integer(longestStreak.length)} dias seguidos com commits registrados`,
        }
      : null,

  ({ commits }) =>
    commits === 1
      ? { joke: "O Git esperou o ano inteiro pelo seu episódio especial.", fact: "1 commit no ano" }
      : null,

  ({ commits }) =>
    commits < 20
      ? {
          joke: "Poucos commits, mas cada um com direito a trilha sonora.",
          fact: `${integer(commits)} commits no ano`,
        }
      : null,
];

export function roastFor(stats: YearStats): Roast | null {
  if (stats.commits <= 0) return null;
  for (const rule of RULES) {
    const roast = rule(stats);
    if (roast) return roast;
  }
  return { joke: "O Git pediu uma mensagem curta. Ganhou uma antologia.", fact: `${integer(stats.commits)} commits no ano` };
}
