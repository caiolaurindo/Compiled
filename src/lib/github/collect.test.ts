import { beforeEach, expect, it, vi } from "vitest";
import { graphql } from "./client";
import { collectActivity, hoursIn } from "./collect";
import { HISTORY_QUERY, REPOSITORY_DAYS_QUERY, YEAR_QUERY } from "./queries";

vi.mock("./client", () => ({ graphql: vi.fn(), GitHubError: Error }));

beforeEach(() => vi.clearAllMocks());

it("busca trimestres para completar os dias e não duplica o que já veio no ano", async () => {
  const repository = { name: "repo", nameWithOwner: "user/repo", visibility: "PUBLIC", owner: { login: "user" }, primaryLanguage: null };
  const first = { occurredAt: "2024-03-31T12:00:00Z", commitCount: 7 };
  const more = { occurredAt: "2024-01-01T12:00:00Z", commitCount: 3 };
  vi.mocked(graphql).mockImplementation(async (_token, query, variables) => {
    if (query === YEAR_QUERY) return {
      user: {
        id: "user-id", login: "user", name: null, avatarUrl: null,
        contributionsCollection: {
          contributionCalendar: { totalContributions: 10, weeks: [] },
          restrictedContributionsCount: 0, totalCommitContributions: 10, totalPullRequestReviewContributions: 0,
          commitContributionsByRepository: [{ repository, contributions: { pageInfo: { hasNextPage: true }, nodes: [first] } }],
        },
      },
      prs: { issueCount: 0 },
    };
    if (query === REPOSITORY_DAYS_QUERY) return {
      user: { contributionsCollection: { commitContributionsByRepository: [
        { repository, contributions: { nodes: String(variables.from).includes("01-01") ? [first, more] : [] } },
      ] } },
    };
    if (query === HISTORY_QUERY) return { repository: null };
    throw new Error("Consulta inesperada");
  });

  const activity = await collectActivity({ token: "fixture", login: "user", year: 2024 });
  expect(activity.days).toEqual([{ date: "2024-03-31", count: 7 }, { date: "2024-01-01", count: 3 }]);
  expect(activity.repos).toEqual([{ name: "user/repo", commits: 10, language: null, isPublic: true }]);
  const quarters = vi.mocked(graphql).mock.calls.filter(([, query]) => query === REPOSITORY_DAYS_QUERY);
  expect(quarters).toHaveLength(4);
  expect(quarters[0][2]).toMatchObject({ from: "2024-01-01T00:00:00.000Z", to: "2024-03-31T23:59:59.999Z" });
  expect(quarters[1][2]).toMatchObject({ from: "2024-04-01T00:00:00.000Z" });
});

it("guarda os instantes dos commits da amostra, sem depender do fuso", async () => {
  const repository = { name: "repo", nameWithOwner: "user/repo", visibility: "PUBLIC", owner: { login: "user" }, primaryLanguage: null };
  vi.mocked(graphql).mockImplementation(async (_token, query) => {
    if (query === YEAR_QUERY) return {
      user: {
        id: "user-id", login: "user", name: null, avatarUrl: null,
        contributionsCollection: {
          contributionCalendar: { totalContributions: 2, weeks: [] },
          restrictedContributionsCount: 0, totalCommitContributions: 2, totalPullRequestReviewContributions: 0,
          commitContributionsByRepository: [{ repository, contributions: { pageInfo: { hasNextPage: false }, nodes: [{ occurredAt: "2024-05-01T12:00:00Z", commitCount: 2 }] } }],
        },
      },
      prs: { issueCount: 0 },
    };
    if (query === HISTORY_QUERY) return {
      repository: { defaultBranchRef: { target: { history: {
        pageInfo: { hasNextPage: false, endCursor: null },
        nodes: [
          { committedDate: "2024-05-01T02:15:00Z", additions: 10, deletions: 2 },
          { committedDate: "2024-05-01T14:40:00Z", additions: 6000, deletions: 0 },
        ],
      } } } },
    };
    throw new Error("Consulta inesperada");
  });

  const activity = await collectActivity({ token: "fixture", login: "user", year: 2024 });
  expect(activity.commitTimes).toEqual([Date.UTC(2024, 4, 1, 2, 15), Date.UTC(2024, 4, 1, 14, 40)]);
  expect(activity).not.toHaveProperty("hours");
  expect(activity.linesAdded).toBe(10);
});

it("monta o histograma por hora no fuso pedido", () => {
  const times = [Date.UTC(2024, 4, 1, 2, 15), Date.UTC(2024, 4, 1, 14, 40)];
  const utc = hoursIn(times, "UTC");
  expect(utc[2]).toBe(1);
  expect(utc[14]).toBe(1);
  const saoPaulo = hoursIn(times, "America/Sao_Paulo");
  expect(saoPaulo[23]).toBe(1);
  expect(saoPaulo[11]).toBe(1);
  expect(saoPaulo.reduce((sum, n) => sum + n, 0)).toBe(2);
});
