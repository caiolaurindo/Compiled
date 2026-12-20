import { beforeEach, expect, it, vi } from "vitest";
import { graphql } from "./client";
import { collectActivity } from "./collect";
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

  const activity = await collectActivity({ token: "fixture", login: "user", year: 2024, timeZone: "UTC" });
  expect(activity.days).toEqual([{ date: "2024-03-31", count: 7 }, { date: "2024-01-01", count: 3 }]);
  expect(activity.repos).toEqual([{ name: "user/repo", commits: 10, language: null, isPublic: true }]);
  const quarters = vi.mocked(graphql).mock.calls.filter(([, query]) => query === REPOSITORY_DAYS_QUERY);
  expect(quarters).toHaveLength(4);
  expect(quarters[0][2]).toMatchObject({ from: "2024-01-01T00:00:00.000Z", to: "2024-03-31T23:59:59.999Z" });
  expect(quarters[1][2]).toMatchObject({ from: "2024-04-01T00:00:00.000Z" });
});
