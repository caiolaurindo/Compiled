import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { GitHubError } from "@/lib/github";
import { getStats, NoTokenError, parseTimeZone } from "@/lib/data";
import { parsePalette } from "@/lib/brand";
import { DEMO_LOGIN, parseYear, retrospectiveLoginPath, retrospectivePath } from "@/lib/retrospective";
import { displayUrl, siteUrl } from "@/lib/site";
import { Problem } from "./Problem";

type Props = PageProps<"/[user]">;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { user } = await props.params;
  const title = user === DEMO_LOGIN ? "Exemplo" : `@${user}`;
  const image = `/api/card/${user}?format=landscape`;
  return {
    title,
    description: `A retrospectiva de ${title} em commits, linguagens e horários.`,
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function UserPage(props: Props) {
  const [{ user }, sp] = await Promise.all([props.params, props.searchParams]);
  const year = parseYear(typeof sp.year === "string" ? sp.year : undefined);
  const palette = parsePalette(typeof sp.theme === "string" ? sp.theme : undefined);
  const options = { year, palette };
  const tz = parseTimeZone((await cookies()).get("tz")?.value);
  let stats;
  try {
    stats = await getStats(user, year, tz);
  } catch (e) {
    if (e instanceof GitHubError && e.kind === "not_found") notFound();
    if (e instanceof NoTokenError) return <Problem title="Falta um token para buscar os dados." body="Entre com o GitHub para ver a sua retrospectiva, ou configure GITHUB_TOKEN no servidor para abrir perfis públicos." loginHref={retrospectiveLoginPath(options)} />;
    if (e instanceof GitHubError && e.kind === "rate_limited") return <Problem title="Muita gente compilando ao mesmo tempo." body={e.message} />;
    throw e;
  }
  const login = user.toLowerCase() === DEMO_LOGIN ? DEMO_LOGIN : stats.login;
  const path = retrospectivePath(login, options);
  return <StoryPlayer key={path} stats={stats} palette={palette} routeLogin={user} displayUrl={displayUrl(`/${login}`)} shareUrl={siteUrl() + path} />;
}
