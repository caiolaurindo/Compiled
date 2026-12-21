import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import s from "./versus.module.css";

export const metadata: Metadata = {
  title: "Versus",
  description: "Compare dois perfis públicos do GitHub no mesmo ano.",
};

export default function VersusLayout({ children }: { children: ReactNode }) {
  return (
    <main className={s.page}>
      <header>
        <Link className={s.brand} href="/">
          recompiled
        </Link>
      </header>
      {children}
    </main>
  );
}
