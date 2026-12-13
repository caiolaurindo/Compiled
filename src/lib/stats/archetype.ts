import type { Archetype } from "@/types/stats";
import { WEEKDAYS, compact } from "./labels";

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
}

interface Role {
  name: string;
  test: (s: ArchetypeInput) => boolean;
  reason: (s: ArchetypeInput) => string;
}

/** Em ordem de prioridade: o primeiro que bate define o papel. */
const ROLES: Role[] = [
  {
    name: "O revisor",
    test: s => s.reviews >= 10 && s.reviews >= s.prsMerged * 1.5,
    reason: s => `Você revisou ${s.reviews} PRs: o código dos outros passou pelo seu crivo.`,
  },
  {
    name: "O faxineiro",
    test: s => s.linesRemoved > s.linesAdded && s.linesRemoved >= 1000,
    reason: s => `Você apagou ${compact(s.linesRemoved)} linhas, mais do que escreveu. Código bom é código a menos.`,
  },
  {
    name: "O maratonista",
    test: s => s.longestStreak >= 30,
    reason: s => `${s.longestStreak} dias seguidos de commits. Constância é o seu superpoder.`,
  },
  {
    name: "O explorador",
    test: s => s.repos >= 15,
    reason: s => `Commits em ${s.repos} repositórios diferentes. Nenhum projeto ficou parado.`,
  },
  {
    name: "O arquiteto",
    test: s => s.linesAdded >= 20_000,
    reason: s => `Muita coisa nova saiu do zero: ${compact(s.linesAdded)} linhas escritas.`,
  },
  {
    name: "O notívago",
    test: s => s.peakHour !== null && (s.peakHour >= 22 || s.peakHour < 5),
    reason: s => `Seu código sai de verdade às ${s.peakHour}h, quando todo mundo já dormiu.`,
  },
  {
    name: "O construtor",
    test: () => true,
    reason: s => `${s.commits} commits, um tijolo de cada vez.`,
  },
];

function weekdaySuffix(day: number | null): string {
  if (day === null) return "";
  if (day >= 5) return " de fim de semana";
  return " de " + WEEKDAYS[day];
}

export function archetypeFor(s: ArchetypeInput): Archetype {
  const role = ROLES.find(r => r.test(s))!;
  return { title: role.name + weekdaySuffix(s.favoriteWeekday), reason: role.reason(s) };
}
