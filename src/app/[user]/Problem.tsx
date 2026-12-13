import Link from "next/link";
import { Logo } from "@/components/ui/Cells";
import s from "./problem.module.css";

/** Tela de erro ou de estado vazio, no mesmo tom do resto. */
export function Problem({ title, body, login }: { title: string; body: string; login?: boolean }) {
  return (
    <main className={s.wrap}>
      <Logo size="10px" gap="2px" />
      <h1 className={s.title}>{title}</h1>
      <p className={s.body}>{body}</p>
      <div className={s.actions}>
        {login && (
          <a className={s.primary} href="/api/auth/login">
            Entrar com GitHub
          </a>
        )}
        <Link className={s.link} href="/">
          Voltar para o início
        </Link>
      </div>
    </main>
  );
}
