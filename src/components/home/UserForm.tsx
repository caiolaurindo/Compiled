"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cells } from "@/components/ui/Cells";
import { defaultPalette, paletteIds, palettes, paletteStyle, parsePalette } from "@/lib/brand";
import { isValidLogin } from "@/lib/github/login";
import { DEMO_LOGIN, retrospectiveLoginPath, retrospectivePath } from "@/lib/retrospective";
import s from "./home.module.css";

const PREVIEW_GRID = [
  "00001200000000000100100000012410",
  "00102120000001011232100001234321",
  "01023411000122123441210013342310",
  "01234322102343341223121343211000",
  "13441232334324210012234321000100",
  "23110012421011000000121000000000",
  "11000001100000000001000000000000",
].map(row => Array.from(row, Number));

interface Props {
  currentYear: number;
  firstYear: number;
  sessionLogin?: string;
  canLogin: boolean;
  loginError?: string;
}

/** Guarda o fuso de quem está vendo, para o horário de pico sair no relógio certo. */
function rememberTimeZone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
}

export function UserForm({ currentYear, firstYear, sessionLogin, canLogin, loginError }: Props) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [year, setYear] = useState(currentYear);
  const [palette, setPalette] = useState(defaultPalette);
  const [error, setError] = useState<string | null>(null);
  const years = Array.from({ length: currentYear - firstYear + 1 }, (_, i) => currentYear - i);
  const options = { year, palette };

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const login = sessionLogin ?? value.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "");
    if (!isValidLogin(login)) {
      setError("Digite um nome de usuário válido, como no endereço do perfil.");
      return;
    }

    rememberTimeZone();
    router.push(retrospectivePath(login, options));
  }

  return (
    <form className={s.hero} style={paletteStyle(palette) as CSSProperties} onSubmit={submit} noValidate>
      <div className={s.intro}>
        <h1 className={s.title}>Seu <span>{year}</span>, compilado.</h1>
        <p className={s.lead}>
          <span className={s.fullLead}>Seus commits, dias de contribuição, linguagens favoritas e horários mais produtivos, transformados em uma retrospectiva interativa para explorar e compartilhar.</span>
          <span className={s.shortLead}>Seu ano de código no GitHub em stories para compartilhar.</span>
        </p>
      </div>

      <div className={s.controls}>
        {!sessionLogin && (
          <div className={s.user}>
            <label htmlFor="login">Usuário do GitHub</label>
            <div className={s.field}>
              <span className={s.at} aria-hidden>@</span>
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
            </div>
            {error && <p id="login-error" className={s.error} role="alert">{error}</p>}
          </div>
        )}
        <label className={s.year}>
          Ano
          <select name="year" value={year} onChange={e => setYear(Number(e.target.value))}>
            {years.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <fieldset className={s.palette}>
          <legend>Escolha o tema</legend>
          <div className={s.swatches}>
            {paletteIds.map(id => (
              <label key={id} className={s.swatch} style={paletteStyle(id) as CSSProperties}>
                <input
                  className="visually-hidden"
                  type="radio"
                  name="theme"
                  value={id}
                  checked={id === palette}
                  onChange={e => setPalette(parsePalette(e.target.value))}
                />
                <Cells className={s.swatchFace} matrix={[[2, 3], [3, 4]]} size="0.875rem" gap="2px" />
                {palettes[id].label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className={s.preview}>
        <div className={s.previewMeta}>
          <span>Prévia do tema</span>
          <span>{year}</span>
        </div>
        <Cells
          matrix={PREVIEW_GRID}
          size="calc((100cqw + var(--gap)) / var(--cols) - var(--gap))"
          gap="var(--preview-gap)"
          label={`Prévia de ${year} em ${palettes[palette].label.toLowerCase()}`}
        />
      </div>

      <div className={s.actions}>
        <button type="submit" className={s.submit}>
          {sessionLogin ? `Ver o meu ${year}` : "Compilar meu ano"}
        </button>

        <div className={s.alt}>
          {!sessionLogin && canLogin && (
            <span>Tem repositórios privados? <a href={retrospectiveLoginPath(options)} onClick={rememberTimeZone}>Entre com o GitHub</a></span>
          )}
          <Link href={retrospectivePath(DEMO_LOGIN, options)} prefetch={false}>Ver um exemplo</Link>
          <Link href={`/versus?year=${year}`} prefetch={false}>Comparar perfis</Link>
        </div>

        {loginError && <p className={s.notice} role="alert">{loginError}</p>}
      </div>
    </form>
  );
}
