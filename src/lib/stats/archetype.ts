import type { Archetype, ArchetypeId } from "@/types/stats";
import { WEEKDAYS, integer } from "./labels";

export interface ArchetypeInput {
  favoriteWeekday: number | null;
  peakHour: number | null;
  longestStreak: number;
  linesAdded: number;
  linesRemoved: number;
  repos: number;
  prsMerged: number;
  reviews: number;
  commits: number;
  /** Commits no dia mais ativo do ano. */
  peakDayCommits: number;
  /** Quantas linguagens aparecem nos repositórios com commits. */
  languageCount: number;
  /** Linguagem com mais commits e a fração deles (0 a 1). */
  topLanguage: { name: string; share: number } | null;
}

interface Personality {
  id: ArchetypeId;
  name: string;
  tagline: string;
  reason: (s: ArchetypeInput) => string;
}

/** Quando mais de uma regra é atendida, vale a primeira desta lista. */
const PERSONALITIES: (Personality & { test: (s: ArchetypeInput) => boolean })[] = [
  {
    id: "reviewer",
    name: "O revisor",
    tagline: "Seu olhar vai além do diff.",
    test: s => s.reviews >= 10 && s.reviews >= s.prsMerged * 1.5,
    reason: s => `${integer(s.reviews)} revisões de PR · ${integer(s.prsMerged)} PRs mesclados`,
  },
  {
    id: "cleaner",
    name: "O faxineiro",
    tagline: "Menos código, mais espaço.",
    test: s => s.linesRemoved > s.linesAdded && s.linesRemoved >= 1000,
    reason: s => `${integer(s.linesRemoved)} linhas removidas na amostra, mais que adicionadas`,
  },
  {
    id: "marathoner",
    name: "O maratonista",
    tagline: "Um dia de cada vez dá longe.",
    test: s => s.longestStreak >= 30,
    reason: s => `${integer(s.longestStreak)} dias seguidos com commits`,
  },
  {
    id: "sprinter",
    name: "O velocista",
    tagline: "Quando engata, ninguém segura.",
    test: s => s.peakDayCommits >= 40,
    reason: s => `${integer(s.peakDayCommits)} commits em um único dia`,
  },
  {
    id: "explorer",
    name: "O explorador",
    tagline: "Sempre tem outro repo no mapa.",
    test: s => s.repos >= 15,
    reason: s => `Commits em ${integer(s.repos)} repositórios`,
  },
  {
    id: "polyglot",
    name: "O poliglota",
    tagline: "Fala a língua de qualquer repo.",
    test: s => s.languageCount >= 6,
    reason: s => `Commits em ${integer(s.languageCount)} linguagens`,
  },
  {
    id: "architect",
    name: "O arquiteto",
    tagline: "Você dá forma às ideias.",
    test: s => s.linesAdded >= 20_000,
    reason: s => `${integer(s.linesAdded)} linhas adicionadas na amostra`,
  },
  {
    id: "night-owl",
    name: "O notívago",
    tagline: "Seu turno começa ao anoitecer.",
    test: s => s.peakHour !== null && (s.peakHour >= 22 || s.peakHour < 5),
    reason: s => `Pico de commits na amostra: ${s.peakHour}h`,
  },
  {
    id: "early-bird",
    name: "O madrugador",
    tagline: "O código acorda junto com o sol.",
    test: s => s.peakHour !== null && s.peakHour >= 5 && s.peakHour < 9,
    reason: s => `Pico de commits na amostra: ${s.peakHour}h`,
  },
  {
    id: "specialist",
    name: "O especialista",
    tagline: "Uma linguagem, domínio total.",
    test: s => s.topLanguage !== null && s.topLanguage.share >= 0.9 && s.commits >= 200,
    reason: s => `${Math.round((s.topLanguage?.share ?? 0) * 100)}% dos commits em ${s.topLanguage?.name}`,
  },
];

const BUILDER: Personality = {
  id: "builder",
  name: "O construtor",
  tagline: "Um commit de cada vez.",
  reason: s => `${integer(s.commits)} ${s.commits === 1 ? "commit" : "commits"} no ano`,
};

function weekdaySuffix(day: number | null): string {
  if (day === null) return "";
  if (day >= 5) return " de fim de semana";
  return " de " + WEEKDAYS[day];
}

export function archetypeFor(s: ArchetypeInput): Archetype {
  const { id, name, tagline, reason } = PERSONALITIES.find(personality => personality.test(s)) ?? BUILDER;
  return { id, title: name + weekdaySuffix(s.favoriteWeekday), tagline, reason: reason(s) };
}
