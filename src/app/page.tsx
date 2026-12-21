import Link from "next/link";
import { Logo } from "@/components/ui/Cells";
import { UserForm } from "@/components/home/UserForm";
import { getSession } from "@/lib/session";
import { currentYear, FIRST_YEAR } from "@/lib/retrospective";
import s from "@/components/home/home.module.css";

export default async function Home(props: PageProps<"/">) {
  const sp = await props.searchParams;
  const error = sp.erro === "login" ? "Não deu para entrar. Tente de novo." : undefined;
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
            <Link href={`/${session.login}`} prefetch={false}>@{session.login}</Link>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className={s.linkButton}>
                sair
              </button>
            </form>
          </div>
        )}
      </header>

      <UserForm currentYear={year} firstYear={FIRST_YEAR} sessionLogin={session?.login} canLogin={canLogin} loginError={error} />

      <footer className={s.footer}>
        <span>Your year, compiled.</span>
        <span>Só lemos dados públicos, ou os seus quando você entra.</span>
      </footer>
    </main>
  );
}
