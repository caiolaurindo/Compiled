const CONTRIBUTION_CALENDAR = /* GraphQL */ `
  restrictedContributionsCount
  contributionCalendar {
    totalContributions
    weeks { contributionDays { date contributionCount } }
  }
`;

export const CONTRIBUTION_CALENDAR_QUERY = /* GraphQL */ `
  query Calendar($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        ${CONTRIBUTION_CALENDAR}
      }
    }
  }
`;

/** Perfil, calendário de contribuições, commits por repositório, reviews e PRs merged. */
export const YEAR_QUERY = /* GraphQL */ `
  query Year($login: String!, $from: DateTime!, $to: DateTime!, $prQuery: String!) {
    user(login: $login) {
      id
      login
      name
      avatarUrl(size: 256)
      contributionsCollection(from: $from, to: $to) {
        ${CONTRIBUTION_CALENDAR}
        totalCommitContributions
        totalPullRequestReviewContributions
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            name
            nameWithOwner
            visibility
            owner { login }
            primaryLanguage { name }
          }
          contributions(first: 100) {
            pageInfo { hasNextPage }
            nodes { occurredAt commitCount }
          }
        }
      }
    }
    prs: search(query: $prQuery, type: ISSUE, first: 0) {
      issueCount
    }
  }
`;

export const REPOSITORY_DAYS_QUERY = /* GraphQL */ `
  query RepositoryDays($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        commitContributionsByRepository(maxRepositories: 100) {
          repository { nameWithOwner }
          contributions(first: 100) { nodes { occurredAt commitCount } }
        }
      }
    }
  }
`;

/** Histórico de commits do autor num repositório: horário e linhas. */
export const HISTORY_QUERY = /* GraphQL */ `
  query History($owner: String!, $name: String!, $author: ID!, $since: GitTimestamp!, $until: GitTimestamp!, $after: String) {
    repository(owner: $owner, name: $name) {
      defaultBranchRef {
        target {
          ... on Commit {
            history(first: 100, after: $after, author: { id: $author }, since: $since, until: $until) {
              pageInfo { hasNextPage endCursor }
              nodes { committedDate additions deletions }
            }
          }
        }
      }
    }
  }
`;

/** Quem é o dono do token (usado depois do login). */
export const VIEWER_QUERY = /* GraphQL */ `
  query Viewer { viewer { login } }
`;

export interface ContributionCalendarFields {
  restrictedContributionsCount: number;
  contributionCalendar: {
    totalContributions: number;
    weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
  };
}

export interface ContributionCalendarResult {
  user: { contributionsCollection: ContributionCalendarFields } | null;
}

export interface YearQueryResult {
  user: {
    id: string;
    login: string;
    name: string | null;
    avatarUrl: string;
    contributionsCollection: ContributionCalendarFields & {
      totalCommitContributions: number;
      totalPullRequestReviewContributions: number;
      commitContributionsByRepository: {
        repository: { name: string; nameWithOwner: string; visibility: "PUBLIC" | "PRIVATE" | "INTERNAL"; owner: { login: string }; primaryLanguage: { name: string } | null };
        contributions: {
          pageInfo: { hasNextPage: boolean };
          nodes: RepositoryDay[];
        };
      }[];
    };
  } | null;
  prs: { issueCount: number };
}

interface RepositoryDay {
  occurredAt: string;
  commitCount: number;
}

export interface RepositoryDaysResult {
  user: {
    contributionsCollection: {
      commitContributionsByRepository: {
        repository: { nameWithOwner: string };
        contributions: { nodes: RepositoryDay[] };
      }[];
    };
  } | null;
}

export interface HistoryQueryResult {
  repository: {
    defaultBranchRef: {
      target: {
        history?: {
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
          nodes: { committedDate: string; additions: number; deletions: number }[];
        };
      };
    } | null;
  } | null;
}
