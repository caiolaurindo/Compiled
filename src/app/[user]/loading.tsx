import { Cells } from "@/components/ui/Cells";
import s from "./loading.module.css";

/** Enquanto os dados chegam: um grid acendendo sem parar. */
export default function Loading() {
  const matrix = Array.from({ length: 7 }, (_, r) => Array.from({ length: 20 }, (_, c) => 1 + ((r * 3 + c * 7) % 4)));
  return (
    <main className={s.wrap} aria-busy="true">
      <Cells matrix={matrix} size="12px" gap="3px" animate stagger={14} className={s.grid} />
      <p className={s.text}>Compilando o seu ano…</p>
    </main>
  );
}
