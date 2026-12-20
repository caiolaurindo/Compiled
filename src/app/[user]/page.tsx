import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { GitHubError } from "@/lib/github";
import { getStatsView, NoTokenError, parseTimeZone } from "@/lib/data";
import { cardPath } from "@/lib/card";
import { RateLimitError } from "@/lib/rate-limit";
import { parsePalette } from "@/lib/brand";
import { DEMO_LOGIN, parseYear, retrospectiveLoginPath, retrospectivePath } from "@/lib/retrospective";
import { displayUrl, siteUrl } from "@/lib/site";
import { Problem } from "./Problem";

type Props = PageProps<"/[user]">;

async function resolveOptions(searchParams: Props["searchParams"]) {
  const { year, theme, tz } = await searchParams;
  return {
    year: parseYear(typeof year === "string" ? year : undefined),
    palette: parsePalette(typeof theme === "string" ? theme : undefined),
    tz: typeof tz === "string" ? tz : undefined,
  };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const [{ user }, { tz, ...options }] = await Promise.all([props.params, resolveOptions(props.searchParams)]);
  const login = user.toLowerCase() === DEMO_LOGIN ? DEMO_LOGIN : user;
  const title = login === DEMO_LOGIN ? "Exemplo" : `@${login}`;
  const image = cardPath(login, { ...options, timeZone: parseTimeZone(tz), format: "landscape", scope: "public" });
  return {
    title,
    description: `A retrospectiva de ${title} em commits, linguagens e horários.`,
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function UserPage(props: Props) {
  const [{ user }, { tz, ...options }] = await Promise.all([props.params, resolveOptions(props.searchParams)]);
  const timeZone = parseTimeZone(tz ?? (await cookies()).get("tz")?.value);
  let view;
  try {
    view = await getStatsView(user, options.year, timeZone);
  } catch (e) {
    if (e instanceof GitHubError && e.kind === "not_found") notFound();
    if (e instanceof NoTokenError) return <Problem title="Falta um token para buscar os dados." body="Entre com o GitHub para ver a sua retrospectiva, ou configure GITHUB_TOKEN no servidor para abrir perfis públicos." loginHref={retrospectiveLoginPath(options)} />;
    if (e instanceof RateLimitError || (e instanceof GitHubError && e.kind === "rate_limited")) {
      return <Problem title="Muita gente compilando ao mesmo tempo." body={e.message} />;
    }
    throw e;
  }
  const { stats, personal } = view;
  const login = user.toLowerCase() === DEMO_LOGIN ? DEMO_LOGIN : stats.login;
  const path = retrospectivePath(login, { ...options, timeZone });
  return (
    <StoryPlayer
      key={path}
      stats={stats}
      palette={options.palette}
      timeZone={timeZone}
      personalCard={personal}
      routeLogin={login}
      displayUrl={displayUrl(`/${login}`)}
      shareUrl={siteUrl() + path}
    />
  );
}
