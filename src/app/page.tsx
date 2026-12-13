import Link from "next/link";
import { Logo } from "@/components/ui/Cells";
import { UserForm } from "@/components/home/UserForm";
import { getSession } from "@/lib/session";
import { currentYear } from "@/lib/data";
import s from "@/components/home/home.module.css";

const ERRORS: Record<string, string> = {
  login: "Não deu para entrar. Tente de novo.",
};

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const error = typeof sp.erro === "string" ? ERRORS[sp.erro] : undefined;
  const session = await getSession();
  const canLogin = !!process.env.GITHUB_CLIENT_ID;
  const year = currentYear();

  return (
    <main className={s.page}>
      <header className={s.header}>
        <Link href="/" className={s.brand}>
          <Logo size="5px" gap="1px" />
          compiled
        </Link>
        {session && (
          <div className={s.session}>
            <Link href={`/${session.login}`}>@{session.login}</Link>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className={s.linkButton}>
                sair
              </button>
            </form>
          </div>
        )}
      </header>

      <section className={s.hero}>
        <div>
          <h1 className={s.title}>Seu {year}, compilado.</h1>
          <p className={s.lead}>
            Commits, sequências, linguagens e o horário em que o seu código sai de verdade, em stories para ver e compartilhar.
          </p>

          {session ? (
            <div className={s.alt} style={{ marginTop: "2rem" }}>
              <Link href={`/${session.login}`} className={s.submit} style={{ textDecoration: "none" }}>
                Ver o meu {year}
              </Link>
            </div>
          ) : (
            <UserForm />
          )}

          <div className={s.alt}>
            {!session && canLogin && (
              <span>
                Tem repositórios privados? <a href="/api/auth/login">Entre com o GitHub</a> para incluir tudo.
              </span>
            )}
            <Link href="/demo">Ver um exemplo</Link>
          </div>

          {error && (
            <p className={s.notice} role="alert">
              {error}
            </p>
          )}
        </div>

        <div className={s.mark}>
          <Logo size="clamp(18px, 3.4vw, 38px)" gap="clamp(4px, 0.7vw, 8px)" animate />
        </div>
      </section>

      <footer className={s.footer}>
        <span>Your year, compiled.</span>
        <span>Só lemos dados públicos, ou os seus quando você entra.</span>
      </footer>
    </main>
  );
}
