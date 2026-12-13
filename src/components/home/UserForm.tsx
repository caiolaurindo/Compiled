"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import s from "./home.module.css";

const LOGIN_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** Guarda o fuso de quem está vendo, para o horário de pico sair no relógio certo. */
export function rememberTimeZone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
}

export function UserForm() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const login = value.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "");
    if (!LOGIN_RE.test(login)) {
      setError("Digite um nome de usuário válido, como no endereço do perfil.");
      return;
    }
    rememberTimeZone();
    router.push(`/${login}`);
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <label htmlFor="login" className="visually-hidden">
        Nome de usuário
      </label>
      <div className={s.field}>
        <span className={s.at} aria-hidden>
          @
        </span>
        <input
          id="login"
          name="login"
          className={s.input}
          placeholder="seu-usuario"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={e => { setValue(e.target.value); setError(null); }}
          aria-invalid={!!error}
          aria-describedby={error ? "login-error" : undefined}
        />
        <button type="submit" className={s.submit}>
          Compilar meu ano
        </button>
      </div>
      {error && (
        <p id="login-error" className={s.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
