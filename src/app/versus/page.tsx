import type { CSSProperties } from "react";
import { redirect } from "next/navigation";
import { paletteStyle, parsePalette } from "@/lib/brand";
import { parseTimeZone } from "@/lib/data";
import { parseYear } from "@/lib/retrospective";
import { versusLogin, versusPath } from "@/lib/versus";
import { VersusForm } from "./VersusForm";
import s from "./versus.module.css";

export default async function VersusPage({ searchParams }: PageProps<"/versus">) {
  const { a, b, year: yearParam, tz, theme } = await searchParams;
  const year = parseYear(typeof yearParam === "string" ? yearParam : undefined);
  const timeZone = typeof tz === "string" ? parseTimeZone(tz) : undefined;
  const palette = parsePalette(typeof theme === "string" ? theme : undefined);
  const loginA = versusLogin(a);
  const loginB = versusLogin(b);
  if (loginA && loginB) redirect(versusPath(loginA, loginB, year, timeZone, palette));

  return (
    <div className={s.themed} style={paletteStyle(palette) as CSSProperties}>
      <h1 className={s.title}>Versus</h1>
      <p className={s.lead}>Compare a atividade de dois perfis públicos do GitHub no mesmo ano.</p>
      <VersusForm a={loginA ?? ""} b={loginB ?? ""} year={year} timeZone={timeZone} palette={palette} />
      {(a !== undefined || b !== undefined) && (
        <p className={s.problem} role="alert">Confira os dois nomes de usuário do GitHub e tente novamente.</p>
      )}
    </div>
  );
}
