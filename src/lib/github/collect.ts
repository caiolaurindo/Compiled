import type { ContributionSummary, DayCount, RawActivity } from "@/types/stats";
import { GitHubError, graphql } from "./client";
import {
  CONTRIBUTION_CALENDAR_QUERY,
  HISTORY_QUERY,
  YEAR_QUERY,
  type ContributionCalendarFields,
  type ContributionCalendarResult,
  type HistoryQueryResult,
  type YearQueryResult,
} from "./queries";

/** Quantos repositórios (os com mais commits) entram na amostra de horário e linhas. */
const HISTORY_REPOS = 8;
/** Páginas de 100 commits lidas por repositório na amostra. */
const HISTORY_PAGES = 5;
/** Páginas extras de dias por repositório (100 dias cada). */
const MAX_DAY_PAGES = 4;

export interface CollectOptions {
  token: string;
  login: string;
  year: number;
  /** Fuso para o horário de pico, ex.: America/Sao_Paulo */
  timeZone: string;
}

function hourIn(iso: string, timeZone: string): number {
  const h = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date(iso));
  return Number(h) % 24;
}

function yearRange(year: number) {
  return { from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` };
}

function contributionSummary(fields: ContributionCalendarFields): ContributionSummary {
  return {
    total: fields.contributionCalendar.totalContributions,
    restricted: fields.restrictedContributionsCount,
    days: fields.contributionCalendar.weeks.flatMap(week =>
      week.contributionDays.map(day => ({ date: day.date, count: day.contributionCount })),
    ),
  };
}

export async function collectContributionCalendar(token: string, login: string, year: number): Promise<ContributionSummary | undefined> {
  const result = await graphql<ContributionCalendarResult>(token, CONTRIBUTION_CALENDAR_QUERY, { login, ...yearRange(year) });
  return result.user ? contributionSummary(result.user.contributionsCollection) : undefined;
}

export async function collectActivity({ token, login, year, timeZone }: CollectOptions): Promise<RawActivity> {
  const { from, to } = yearRange(year);
  const prQuery = `author:${login} is:pr is:merged merged:${year}-01-01..${year}-12-31`;

  const first = await graphql<YearQueryResult>(token, YEAR_QUERY, { login, from, to, prQuery, after: null });
  const user = first.user;
  if (!user) throw new GitHubError("Usuário não encontrado.", 404, "not_found");

  const collection = user.contributionsCollection;
  const repos = collection.commitContributionsByRepository.map(r => ({
    name: r.repository.name,
    owner: r.repository.owner.login,
    full: r.repository.nameWithOwner,
    language: r.repository.primaryLanguage?.name ?? null,
    nodes: [...r.contributions.nodes],
    page: r.contributions.pageInfo,
  }));

  // Repositórios com mais de 100 dias de commit: busca as próximas páginas.
  // O cursor da conexão é posicional, então o mesmo `after` serve para todos.
  for (let page = 0; page < MAX_DAY_PAGES; page++) {
    const pending = repos.filter(r => r.page.hasNextPage && r.page.endCursor);
    if (!pending.length) break;
    const next = await graphql<YearQueryResult>(token, YEAR_QUERY, { login, from, to, prQuery, after: pending[0].page.endCursor });
    const byName = new Map(next.user?.contributionsCollection.commitContributionsByRepository.map(r => [r.repository.nameWithOwner, r.contributions]) ?? []);
    for (const r of pending) {
      const more = byName.get(r.full);
      if (more) { r.nodes.push(...more.nodes); r.page = more.pageInfo; } else r.page = { hasNextPage: false, endCursor: null };
    }
  }

  const dayMap = new Map<string, number>();
  const repoActivity = repos.map(r => {
    let commits = 0;
    for (const n of r.nodes) {
      const date = n.occurredAt.slice(0, 10);
      dayMap.set(date, (dayMap.get(date) ?? 0) + n.commitCount);
      commits += n.commitCount;
    }
    return { name: r.full, commits, language: r.language, owner: r.owner, repo: r.name };
  });
  const days: DayCount[] = [...dayMap].map(([date, count]) => ({ date, count }));

  // Amostra de horário e linhas nos repositórios principais.
  const hours = Array(24).fill(0);
  let linesAdded = 0;
  let linesRemoved = 0;
  const top = [...repoActivity].sort((a, b) => b.commits - a.commits).slice(0, HISTORY_REPOS);
  await Promise.all(
    top.map(async r => {
      let after: string | null = null;
      for (let page = 0; page < HISTORY_PAGES; page++) {
        let res: HistoryQueryResult;
        try {
          res = await graphql<HistoryQueryResult>(token, HISTORY_QUERY, { owner: r.owner, name: r.repo, author: user.id, since: from, until: to, after });
        } catch (e) {
          if (e instanceof GitHubError && e.kind === "rate_limited") throw e;
          return; // repositório sem acesso: segue sem ele
        }
        const history = res.repository?.defaultBranchRef?.target.history;
        if (!history) return;
        for (const c of history.nodes) {
          hours[hourIn(c.committedDate, timeZone)]++;
          // Commits gigantes (dependências, arquivos gerados) distorcem as linhas.
          if (c.additions + c.deletions <= 5000) { linesAdded += c.additions; linesRemoved += c.deletions; }
        }
        if (!history.pageInfo.hasNextPage) return;
        after = history.pageInfo.endCursor;
      }
    }),
  );

  return {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    year,
    totalCommits: collection.totalCommitContributions,
    contributions: contributionSummary(collection),
    days,
    hours,
    linesAdded,
    linesRemoved,
    repos: repoActivity.map(({ name, commits, language }) => ({ name, commits, language })),
    prsMerged: first.prs.issueCount,
    reviews: collection.totalPullRequestReviewContributions,
    asOf: new Date().toISOString().slice(0, 10),
  };
}
