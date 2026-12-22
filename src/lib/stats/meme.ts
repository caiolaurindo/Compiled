import type { YearStats } from "@/types/stats";
import { daysBetween } from "./dates";

export interface ProfileMeme {
  title: string;
  description: string;
  audio: string;
}

const MEMES = {
  operador: ["Operador de ChatGPT", "Desenvolvedor por formação, engenheiro de prompt por necessidade. A IA programa, você aprova."],
  vibe: ["Vibe Coder", "Você não sabe exatamente como funciona, mas sentiu que ia dar certo. E deu. Talvez."],
  junior: ["Dev Júnior", "Cada bug resolvido desbloqueia três novas missões secundárias."],
  estagiario: ["O Estagiário", "Entrou para aprender e, quando percebeu, estava responsável pela produção."],
  trevas: ["Sênior das Trevas", "Seu código funciona por meio de forças que a documentação oficial não consegue explicar."],
  pleno: ["Pleno de Schrödinger", "Você é sênior ou júnior, dependendo de quem abriu a task."],
  gambiarra: ["Full Gambiarra", "Se funciona, é arquitetura. Se parar de funcionar, é dívida técnica."],
  clt: ["Dev CLT", "Às 18h, até o seu localhost entra em horário de descanso."],
  fantasma: ["Dev Fantasma", "Surge do nada, faz um commit e desaparece por mais três semanas."],
  pedreiro: ["Pedreiro de Software", "Não precisa de arquitetura sofisticada. Com dois ifs e um for, levanta qualquer sistema."],
  apocalipse: ["Dev do Apocalipse", "Sexta-feira, fim do expediente. O momento perfeito para fazer deploy em produção."],
  nasa: ["Arquiteto de NASA", "O cliente pediu um CRUD. Você entregou sete microsserviços e um cluster Kubernetes."],
  coruja: ["Dev Coruja", "Enquanto os outros dormem, você transforma cafeína em commits questionáveis."],
  enzo: ["Enzo do JavaScript", "Conhece 27 frameworks, já trocou de stack três vezes este mês e ainda não terminou o portfólio."],
  legado: ["Herdeiro do Legado", "Mantém um sistema mais velho que você. Ninguém sabe quem criou, mas todo mundo tem medo de mexer."],
} as const;

type MemeId = keyof typeof MEMES;
const STANDARD_MEMES: MemeId[] = ["vibe", "junior", "estagiario", "pleno", "operador"];
const JS_FAMILY = /^(Java|Type)Script$/i;
const WEB_STYLES = /^(HTML|CSS|SCSS|Sass|Less)$/i;

export function memeFor(stats: YearStats, draw = Math.random()): ProfileMeme {
  const { commits, repos, linesAdded, linesRemoved, peakHour, favoriteWeekday, highlights } = stats;
  const activeDays = stats.calendar.filter(day => day.count > 0);
  const sporadic = activeDays.length <= 36 && activeDays.some((day, index) =>
    index > 0 && daysBetween(activeDays[index - 1].date, day.date) >= 22,
  );
  const jsShare = stats.languages.reduce((share, { name, percent }) => share + (JS_FAMILY.test(name) ? percent : 0), 0);
  const usesAnotherLanguage = stats.languages.some(({ name, percent }) =>
    percent >= 10 && !JS_FAMILY.test(name) && !WEB_STYLES.test(name),
  );
  const matches: (MemeId | false)[] = [
    linesRemoved >= 250 && linesRemoved > linesAdded && "trevas",
    repos >= 3 && (stats.peakDay?.count ?? 0) >= Math.max(12, commits * 0.10) && "gambiarra",
    peakHour !== null && peakHour >= 9 && peakHour < 18 && favoriteWeekday !== null && favoriteWeekday < 5 && "clt",
    commits > 0 && (commits <= 12 || sporadic) && "fantasma",
    linesAdded >= 1000 && "pedreiro",
    highlights.fridayCommits >= Math.max(4, highlights.detailedCommits * 0.22) && "apocalipse",
    repos >= 12 && linesAdded >= 10_000 && "nasa",
    ((peakHour !== null && (peakHour >= 22 || peakHour < 5)) ||
      highlights.midnightCommits >= Math.max(4, highlights.sampledCommits * 0.16)) && "coruja",
    jsShare >= 60 && usesAnotherLanguage && "enzo",
    repos > 0 && repos <= 3 && commits >= 80 && (stats.longestStreak?.length ?? 0) >= 5 && "legado",
  ];
  const pool = [...STANDARD_MEMES, ...matches.filter(id => id !== false)];
  const id = pool[Math.floor(draw * pool.length)];
  const [title, description] = MEMES[id];
  return { title, description, audio: `/audio/memes/${id}.mp3` };
}
