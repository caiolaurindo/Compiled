import { UserForm } from "@/components/home/UserForm";
import { getSession } from "@/lib/session";
import { currentYear, FIRST_YEAR } from "@/lib/retrospective";
import { computeStats, sampleActivity } from "@/lib/stats";
import s from "@/components/home/home.module.css";

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const error = sp.erro === "login" ? "Não deu para entrar. Tente de novo." : undefined;
  const session = await getSession();
  const canLogin = !!process.env.GITHUB_CLIENT_ID;
  const year = currentYear();
  const demo = computeStats(sampleActivity(year));
  const sample = {
    commits: demo.commits,
    streak: demo.longestStreak?.length ?? null,
    language: demo.languages[0] ?? null,
  };

  return (
    <main className={s.page}>
      {/* O cabeçalho fica no formulário, porque o seletor de modo dele controla a página. */}
      <UserForm
        currentYear={year}
        firstYear={FIRST_YEAR}
        sessionLogin={session?.login}
        canLogin={canLogin}
        loginError={error}
        initialMode={sp.modo === "versus" ? "versus" : "solo"}
        sample={sample}
      />

      <footer className={s.footer}>
        <span>Seu ano, recompiled.</span>
        <span>
          Desenvolvido por{" "}
          <a href="https://github.com/erickpxd" target="_blank" rel="noopener noreferrer">
            Erick Monteiro
          </a>
          {" e "}
          <a href="https://github.com/caiolaurindo" target="_blank" rel="noopener noreferrer">
            Caio Laurindo
          </a>
        </span>
      </footer>
    </main>
  );
}
