"use client";

import { useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { defaultPalette, type PaletteId } from "@/lib/brand";
import { currentYear, FIRST_YEAR } from "@/lib/retrospective";
import s from "./versus.module.css";

export function VersusForm({ a = "", b = "", year, timeZone, palette = defaultPalette }: {
  a?: string;
  b?: string;
  year: number;
  timeZone?: string;
  palette?: PaletteId;
}) {
  const latest = currentYear();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const query = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string") query.set(key, value);
    }
    startTransition(() => router.push(`/versus?${query}`));
  }

  return (
    <form className={s.form} action="/versus" method="get" onSubmit={submit}>
      <label>
        Primeiro perfil
        <input name="a" defaultValue={a} placeholder="@usuario" required maxLength={40} autoCapitalize="none" spellCheck={false} />
      </label>
      <label>
        Segundo perfil
        <input name="b" defaultValue={b} placeholder="@usuario" required maxLength={40} autoCapitalize="none" spellCheck={false} />
      </label>
      <label>
        Ano
        <select name="year" defaultValue={year}>
          {Array.from({ length: latest - FIRST_YEAR + 1 }, (_, index) => latest - index).map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </label>
      {timeZone && <input type="hidden" name="tz" value={timeZone} />}
      {palette !== defaultPalette && <input type="hidden" name="theme" value={palette} />}
      <button type="submit" disabled={pending}>{pending ? "Carregando…" : "Comparar"}</button>
    </form>
  );
}
