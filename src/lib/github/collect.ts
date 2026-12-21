import type { ContributionSummary, DayCount, RawActivity } from "@/types/stats";
import { GitHubError, graphql } from "./client";
import {
  CONTRIBUTION_CALENDAR_QUERY,
  HISTORY_QUERY,
  REPOSITORY_DAYS_QUERY,
  YEAR_QUERY,
  type ContributionCalendarFields,
  type ContributionCalendarResult,
  type HistoryQueryResult,
  type RepositoryDaysResult,
  type YearQueryResult,
} from "./queries";

/** Quantos repositórios (os com mais commits) entram na amostra de horário e linhas. */
const HISTORY_REPOS = 8;
/** Páginas de 100 commits lidas por repositório na amostra. */
const HISTORY_PAGES = 5;

export interface CollectOptions {
  token: string;
  login: string;
  year: number;
}

/**
 * Atividade coletada, sem depender do fuso: guarda o instante (ms) de cada commit da amostra
 * e o histograma por hora é montado depois, com `hoursIn`. Assim o fuso não exige outra coleta.
 */
export type CollectedActivity = Omit<RawActivity, "hours"> & { commitTimes: number[] };

/** Commits por hora do dia (24 posições) no fuso indicado. */
export function hoursIn(commitTimes: number[], timeZone: string): number[] {
  const hours = Array(24).fill(0);
  const hour = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone });
  for (const time of commitTimes) hours[Number(hour.format(time)) % 24]++;
  return hours;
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

export async function collectActivity({ token, login, year }: CollectOptions): Promise<CollectedActivity> {
  const { from, to } = yearRange(year);
  const prQuery = `author:${login} is:pr is:merged merged:${year}-01-01..${year}-12-31`;

  const first = await graphql<YearQueryResult>(token, YEAR_QUERY, { login, from, to, prQuery });
  const user = first.user;
  if (!user) throw new GitHubError("Usuário não encontrado.", 404, "not_found");

  const collection = user.contributionsCollection;
  const repos = collection.commitContributionsByRepository.map(r => ({
    name: r.repository.name,
    owner: r.repository.owner.login,
    full: r.repository.nameWithOwner,
    isPublic: r.repository.visibility === "PUBLIC",
    language: r.repository.primaryLanguage?.name ?? null,
    days: new Map(r.contributions.nodes.map(node => [node.occurredAt.slice(0, 10), node.commitCount])),
    needsMoreDays: r.contributions.pageInfo.hasNextPage,
  }));

  if (repos.some(repo => repo.needsMoreDays)) {
    // Cada trimestre cabe em uma página de 100 dias por repositório.
    const quarters = await Promise.all([0, 3, 6, 9].map(month =>
      graphql<RepositoryDaysResult>(token, REPOSITORY_DAYS_QUERY, {
        login,
        from: new Date(Date.UTC(year, month, 1)).toISOString(),
        to: new Date(Date.UTC(year, month + 3, 1) - 1).toISOString(),
      }),
    ));
    const byName = new Map(repos.map(repo => [repo.full, repo]));
    for (const quarter of quarters) {
      for (const result of quarter.user?.contributionsCollection.commitContributionsByRepository ?? []) {
        const repo = byName.get(result.repository.nameWithOwner);
        if (!repo?.needsMoreDays) continue;
        for (const node of result.contributions.nodes) repo.days.set(node.occurredAt.slice(0, 10), node.commitCount);
      }
    }
  }

  const dayMap = new Map<string, number>();
  const repoActivity = repos.map(r => {
    let commits = 0;
    for (const [date, count] of r.days) {
      if (!date.startsWith(`${year}-`)) continue;
      dayMap.set(date, (dayMap.get(date) ?? 0) + count);
      commits += count;
    }
    return { name: r.full, commits, language: r.language, isPublic: r.isPublic, owner: r.owner, repo: r.name };
  });
  const days: DayCount[] = [...dayMap].map(([date, count]) => ({ date, count }));

  // Amostra de horário e linhas nos repositórios principais.
  const commitTimes: number[] = [];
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
          const time = Date.parse(c.committedDate);
          if (Number.isFinite(time)) commitTimes.push(time);
          // Commits gigantes (dependências, arquivos gerados) distorcem as linhas.
          if (c.additions + c.deletions <= 5000) { linesAdded += c.additions; linesRemoved += c.deletions; }
        }
        if (!history.pageInfo.hasNextPage || !history.pageInfo.endCursor) return;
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
    commitTimes,
    linesAdded,
    linesRemoved,
    repos: repoActivity.map(({ name, commits, language, isPublic }) => ({ name, commits, language, isPublic })),
    prsMerged: first.prs.issueCount,
    reviews: collection.totalPullRequestReviewContributions,
    asOf: new Date().toISOString().slice(0, 10),
  };
}
