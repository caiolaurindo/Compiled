import Link from "next/link";
import { Logo } from "@/components/ui/Cells";
import s from "./problem.module.css";

/** Tela de erro ou de estado vazio, no mesmo tom do resto. */
export function Problem({ title, body, loginHref }: { title: string; body: string; loginHref?: string }) {
  return (
    <main className={s.wrap}>
      <Logo size="7px" gap="1.5px" />
      <h1 className={s.title}>{title}</h1>
      <p className={s.body}>{body}</p>
      <div className={s.actions}>
        {loginHref && (
          <a className={s.primary} href={loginHref}>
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
