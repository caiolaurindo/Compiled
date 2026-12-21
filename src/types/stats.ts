/** Nível de intensidade de um dia no grid (0 = nada, 4 = máximo). */
export type Level = 0 | 1 | 2 | 3 | 4;

export interface DayCount {
  /** Data no formato AAAA-MM-DD. */
  date: string;
  count: number;
}

export interface RepoActivity {
  name: string;
  commits: number;
  language: string | null;
  isPublic?: boolean;
}

export interface CommitHighlights {
  midnightCommits: number;
  sampledCommits: number;
  fridayCommits: number;
  detailedCommits: number;
  favoriteProject: { name: string; commits: number } | null;
}

export interface ContributionSummary {
  total: number;
  restricted: number;
  days: DayCount[];
}

/** Atividade bruta de um ano, como vem da coleta. Tudo o que o cálculo precisa e nada mais. */
export interface RawActivity {
  login: string;
  name: string | null;
  avatarUrl: string | null;
  year: number;
  /** Total anual retornado pelo GitHub, incluindo commits sem detalhamento por dia na coleta. */
  totalCommits?: number;
  contributions?: ContributionSummary;
  /** Commits por dia (dias sem commit podem faltar). */
  days: DayCount[];
  /** Commits por hora do dia (24 posições), no fuso de quem vê. Amostra dos repositórios principais. */
  hours: number[];
  linesAdded: number;
  linesRemoved: number;
  repos: RepoActivity[];
  prsMerged: number;
  reviews: number;
  /** Data de referência para "por dia": hoje, se o ano ainda não acabou. */
  asOf?: string;
}

export interface CalendarDay extends DayCount {
  level: Level;
}

export interface Streak {
  length: number;
  start: string;
  end: string;
}

export interface LanguageShare {
  name: string;
  percent: number;
}

export type ArchetypeId =
  | "reviewer"
  | "cleaner"
  | "marathoner"
  | "sprinter"
  | "explorer"
  | "polyglot"
  | "architect"
  | "night-owl"
  | "early-bird"
  | "specialist"
  | "builder";

export interface Archetype {
  id: ArchetypeId;
  /** Ex.: "O arquiteto de segunda-feira" */
  title: string;
  tagline: string;
  /** A métrica que determinou a personalidade. */
  reason: string;
}

export interface YearStats {
  login: string;
  name: string | null;
  avatarUrl: string | null;
  year: number;

  commits: number;
  highlights: CommitHighlights;
  contributions?: { total: number; restricted: number; calendar: CalendarDay[] };
  perDay: number;
  /** Todos os dias do ano, em ordem. */
  calendar: CalendarDay[];
  longestStreak: Streak | null;
  peakDay: DayCount | null;
  /** Mês com mais commits (0 = janeiro). */
  topMonth: { month: number; count: number } | null;
  /** Commits por dia da semana, de segunda (0) a domingo (6). */
  weekdays: number[];
  favoriteWeekday: number | null;
  hours: number[];
  peakHour: number | null;
  languages: LanguageShare[];
  linesAdded: number;
  linesRemoved: number;
  repos: number;
  prsMerged: number;
  reviews: number;
  archetype: Archetype;
}
