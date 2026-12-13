import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { StoryPlayer } from "@/components/story/StoryPlayer";
import { GitHubError } from "@/lib/github";
import { DEMO_LOGIN, getStats, NoTokenError, parseTimeZone, parseYear } from "@/lib/data";
import { displayUrl, siteUrl } from "@/lib/site";
import { Problem } from "./Problem";

type Props = PageProps<"/[user]">;

async function load(props: Props) {
  const { user } = await props.params;
  const sp = await props.searchParams;
  const year = parseYear(typeof sp.year === "string" ? sp.year : undefined);
  const tz = parseTimeZone((await cookies()).get("tz")?.value);
  return { user, year, stats: await getStats(user, year, tz) };
}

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
  let data;
  try {
    data = await load(props);
  } catch (e) {
    if (e instanceof GitHubError && e.kind === "not_found") notFound();
    if (e instanceof NoTokenError) return <Problem title="Falta um token para buscar os dados." body="Entre com o GitHub para ver a sua retrospectiva, ou configure GITHUB_TOKEN no servidor para abrir perfis públicos." login />;
    if (e instanceof GitHubError && e.kind === "rate_limited") return <Problem title="Muita gente compilando ao mesmo tempo." body={e.message} />;
    throw e;
  }
  const { user, stats } = data;
  const path = `/${user === DEMO_LOGIN ? DEMO_LOGIN : stats.login}`;
  return <StoryPlayer stats={stats} routeLogin={user} displayUrl={displayUrl(path)} shareUrl={siteUrl() + path} />;
}
