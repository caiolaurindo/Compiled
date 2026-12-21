import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Cells";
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
          <Logo size="5px" gap="1px" />
          compiled
        </Link>
      </header>
      {children}
    </main>
  );
}
