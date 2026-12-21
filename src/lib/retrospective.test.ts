import { describe, expect, it } from "vitest";
import { currentYear, parseRetrospectiveOptions, retrospectiveLoginPath, retrospectivePath } from "./retrospective";

describe("links da retrospectiva", () => {
  it("usa o mesmo ano e tema no perfil e na entrada com GitHub", () => {
    const options = { year: 2025, palette: "blue" } as const;
    expect(retrospectivePath("demo", options)).toBe("/demo?year=2025&theme=blue");
    expect(retrospectiveLoginPath(options)).toBe("/api/auth/login?year=2025&theme=blue");
  });

  it("preserva o ano nos links antigos e assume verde", () => {
    expect(parseRetrospectiveOptions(new URLSearchParams("year=2025"))).toEqual({ year: 2025, palette: "green" });
    expect(parseRetrospectiveOptions(new URLSearchParams())).toEqual({ year: currentYear(), palette: "green" });
  });
});
