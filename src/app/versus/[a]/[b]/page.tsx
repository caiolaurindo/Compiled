import type { CSSProperties } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { getStats, NoTokenError, parseTimeZone } from "@/lib/data";
import { GitHubError } from "@/lib/github";
import { RateLimitError } from "@/lib/rate-limit";
import { paletteStyle, parsePalette, type PaletteId } from "@/lib/brand";
import { DEMO_LOGIN, parseYear, retrospectivePath } from "@/lib/retrospective";
import { integer } from "@/lib/stats/labels";
import { comparableMetrics, versusLogin, versusPath } from "@/lib/versus";
import { VersusForm } from "../../VersusForm";
import s from "../../versus.module.css";

export default async function VersusResult(props: PageProps<"/versus/[a]/[b]">) {
  const [params, { year: yearParam, tz, theme }] = await Promise.all([props.params, props.searchParams]);
  const a = versusLogin(params.a);
  const b = versusLogin(params.b);
  const year = parseYear(typeof yearParam === "string" ? yearParam : undefined);
  const palette = parsePalette(typeof theme === "string" ? theme : undefined);
  const timeZone = parseTimeZone(typeof tz === "string" ? tz : (await cookies()).get("tz")?.value);
  let error = "Confira os dois nomes de usuário do GitHub e tente novamente.";
  let profiles;

  if (a && b) {
    const results = await Promise.allSettled([a, b].map(login => getStats(login, year, timeZone, "public")));
    const [first, second] = results;
    if (first.status === "fulfilled" && second.status === "fulfilled") {
      profiles = [first.value, second.value] as const;
    } else {
      const missing = results.flatMap((result, index) =>
        result.status === "rejected" && result.reason instanceof GitHubError && result.reason.kind === "not_found"
          ? [index === 0 ? a : b] : []);
      const failure: unknown = first.status === "rejected" ? first.reason : second.status === "rejected" ? second.reason : undefined;
      if (missing.length) {
        error = `Perfis não encontrados: ${[...new Set(missing)].map(login => `@${login}`).join(", ")}.`;
      } else if (failure instanceof NoTokenError) {
        error = "A comparação de perfis públicos precisa de um token do GitHub configurado no servidor.";
      } else if (failure instanceof RateLimitError || failure instanceof GitHubError) {
        error = failure.message;
      } else {
        throw failure;
      }
    }
  }

  return (
    <div className={s.themed} style={paletteStyle(palette) as CSSProperties}>
      <h1 className={s.title}>Versus <span>{year}</span></h1>
      <p className={s.lead}>Dois perfis públicos do GitHub no mesmo ano.</p>
      <VersusForm a={a ?? ""} b={b ?? ""} year={year} timeZone={timeZone} palette={palette} />

      {profiles && a && b
        ? <Results profiles={profiles} logins={[a, b]} timeZone={timeZone} palette={palette} />
        : (
          <div className={s.problem} role="alert">
            <p>{error}</p>
            <Link href={versusPath(DEMO_LOGIN, DEMO_LOGIN, year, timeZone, palette)}>Ver os dados de exemplo</Link>
          </div>
        )}
    </div>
  );
}

function Results({ profiles, logins, timeZone, palette }: {
  profiles: Readonly<Parameters<typeof comparableMetrics>>;
  logins: [string, string];
  timeZone: string;
  palette: PaletteId;
}) {
  const { commits, streaks, languages, hours } = comparableMetrics(...profiles);

  return (
    <div className={s.results}>
      <table className={s.table}>
        <caption className="visually-hidden">Comparação de atividade no GitHub</caption>
        <thead>
          <tr>
            <th scope="col">Atividade</th>
            {profiles.map((profile, index) => (
              <th key={index} scope="col">
                <Link href={retrospectivePath(logins[index], { year: profile.year, palette, timeZone })} prefetch={false}>
                  @{logins[index] === DEMO_LOGIN ? DEMO_LOGIN : profile.login}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Commits</th>
            {commits.map((count, index) => <td key={index}><strong className={s.number}>{integer(count)}</strong></td>)}
          </tr>
          {streaks && (
            <tr>
              <th scope="row">Maior sequência <small>com commits registrados</small></th>
              {streaks.map((days, index) => (
                <td key={index}><strong className={s.number}>{integer(days)}</strong> {days === 1 ? "dia" : "dias"}</td>
              ))}
            </tr>
          )}
          {languages && (
            <tr>
              <th scope="row">Linguagens <small>entre as principais</small></th>
              {languages.map((list, index) => (
                <td key={index}>
                  <ul className={s.languages}>
                    {list.map(({ name, percent }) => (
                      <li key={name}>
                        <span>{name}</span>
                        <span className={s.percent}>{percent}%</span>
                        <span className={s.track} aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
          )}
          {hours && (
            <tr>
              <th scope="row">Horários <small>na amostra</small></th>
              {hours.profiles.map(({ shares, peakHour, total }, index) => (
                <td key={index}>
                  <p>Pico às <strong className={s.peak}>{peakHour}h</strong></p>
                  <div className={s.hours} aria-hidden="true">
                    {shares.map((share, hour) => (
                      <i key={hour} style={{ height: share > 0 ? `max(3px, ${share / hours.maxShare * 100}%)` : 0 }} />
                    ))}
                  </div>
                  <div className={s.hourAxis} aria-hidden="true"><span>0h</span><span>12h</span><span>23h</span></div>
                  <small>{integer(total)} commits na amostra</small>
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
      {hours && <p className={s.note}>Fuso {timeZone}. As barras mostram a proporção de commits por hora na amostra de cada perfil.</p>}
      {!streaks && !languages && !hours && (
        <p className={s.note}>Os dois perfis têm dados comparáveis apenas para o total anual de commits.</p>
      )}
    </div>
  );
}
