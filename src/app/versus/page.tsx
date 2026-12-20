import { redirect } from "next/navigation";
import { parseTimeZone } from "@/lib/data";
import { parseYear } from "@/lib/retrospective";
import { versusLogin, versusPath } from "@/lib/versus";
import { VersusForm } from "./VersusForm";
import s from "./versus.module.css";

export default async function VersusPage({ searchParams }: PageProps<"/versus">) {
  const { a, b, year: yearParam, tz } = await searchParams;
  const year = parseYear(typeof yearParam === "string" ? yearParam : undefined);
  const timeZone = typeof tz === "string" ? parseTimeZone(tz) : undefined;
  const loginA = versusLogin(a);
  const loginB = versusLogin(b);
  if (loginA && loginB) redirect(versusPath(loginA, loginB, year, timeZone));

  return (
    <>
      <h1 className={s.title}>Versus</h1>
      <p className={s.lead}>Compare a atividade de dois perfis públicos do GitHub no mesmo ano.</p>
      <VersusForm a={loginA ?? ""} b={loginB ?? ""} year={year} timeZone={timeZone} />
      {(a !== undefined || b !== undefined) && (
        <p className={s.problem} role="alert">Confira os dois nomes de usuário do GitHub e tente novamente.</p>
      )}
    </>
  );
}
