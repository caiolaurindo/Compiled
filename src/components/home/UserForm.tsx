"use client";

import { useState, useTransition, type CSSProperties, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cells } from "@/components/ui/Cells";
import { defaultPalette, paletteIds, palettes, paletteStyle, parsePalette } from "@/lib/brand";
import { isValidLogin } from "@/lib/github/login";
import { DEMO_LOGIN, retrospectiveLoginPath, retrospectivePath } from "@/lib/retrospective";
import { integer } from "@/lib/stats/labels";
import { versusPath } from "@/lib/versus";
import type { LanguageShare } from "@/types/stats";
import s from "./home.module.css";

const toGrid = (rows: string[]) => rows.map(row => Array.from(row, Number));

const PREVIEW_GRID = toGrid([
  "00001200000000000100100000012410",
  "00102120000001011232100001234321",
  "01023411000122123441210013342310",
  "01234322102343341223121343211000",
  "13441232334324210012234321000100",
  "23110012421011000000121000000000",
  "11000001100000000001000000000000",
]);

const RIVAL_GRID = toGrid([
  "00000000100000000000011000000000",
  "10000001210000100000122100000100",
  "21000012321001210001234210001210",
  "32100123432112321012344321012321",
  "43211234443223432123444432123432",
  "32100123321001210001233210001210",
  "10000001100000100000011000000100",
]);

const VERSUS_METRICS = ["Commits", "Maior sequência", "Linguagens", "Horários de pico"];

export type HomeMode = "solo" | "versus";

interface Sample {
  commits: number;
  streak: number | null;
  language: LanguageShare | null;
}

interface Props {
  currentYear: number;
  firstYear: number;
  sessionLogin?: string;
  canLogin: boolean;
  loginError?: string;
  initialMode: HomeMode;
  sample: Sample;
}

type Field = "login" | "versus-a" | "versus-b";

const PREVIEW_CELL = "calc((100cqw + var(--gap)) / var(--cols) - var(--gap))";

/** Guarda o fuso de quem está vendo, para o horário de pico sair no relógio certo. */
function rememberTimeZone() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  document.cookie = `tz=${encodeURIComponent(tz)}; path=/; max-age=31536000; samesite=lax`;
}

/** Aceita "@nome", "nome" ou o endereço do perfil. */
function normalizeLogin(value: string): string {
  return value.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "");
}

/** O texto digitado, pronto para a prévia, ou o rótulo de exemplo. */
function previewHandle(value: string, fallback: string): string {
  const login = normalizeLogin(value);
  return login ? `@${login}` : fallback;
}

export function UserForm({ currentYear, firstYear, sessionLogin, canLogin, loginError, initialMode, sample }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<HomeMode>(initialMode);
  const [value, setValue] = useState("");
  const [first, setFirst] = useState(sessionLogin ?? "");
  const [second, setSecond] = useState("");
  const [year, setYear] = useState(currentYear);
  const [palette, setPalette] = useState(defaultPalette);
  const [error, setError] = useState<{ field: Field; message: string } | null>(null);
  const years = Array.from({ length: currentYear - firstYear + 1 }, (_, i) => currentYear - i);
  const options = { year, palette };
  const versus = mode === "versus";

  function changeMode(next: HomeMode) {
    setMode(next);
    setError(null);
    window.history.replaceState(null, "", next === "versus" ? "/?modo=versus" : "/");
  }

  function fail(field: Field, message: string) {
    setError({ field, message });
    document.getElementById(field)?.focus();
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;

    if (versus) {
      const a = normalizeLogin(first);
      const b = normalizeLogin(second);
      if (!isValidLogin(a)) return fail("versus-a", "Digite um nome de usuário válido no primeiro perfil.");
      if (!isValidLogin(b)) return fail("versus-b", "Digite um nome de usuário válido no segundo perfil.");
      if (a.toLowerCase() === b.toLowerCase()) return fail("versus-b", "Escolha dois perfis diferentes para comparar.");
      rememberTimeZone();
      startTransition(() => router.push(versusPath(a.toLowerCase(), b.toLowerCase(), year, undefined, palette)));
      return;
    }

    const login = sessionLogin ?? normalizeLogin(value);
    if (!isValidLogin(login)) return fail("login", "Digite um nome de usuário válido, como no endereço do perfil.");
    rememberTimeZone();
    startTransition(() => router.push(retrospectivePath(login, options)));
  }

  function loginField(id: Field, label: string, current: string, set: (next: string) => void, placeholder: string) {
    const invalid = error?.field === id;
    return (
      <div className={s.user}>
        <label htmlFor={id}>{label}</label>
        <div className={s.field}>
          <span className={s.at} aria-hidden>@</span>
          <input
            id={id}
            name={id}
            className={s.input}
            placeholder={placeholder}
            autoComplete={id === "versus-b" ? "off" : "username"}
            autoCapitalize="none"
            spellCheck={false}
            value={current}
            onChange={e => { set(e.target.value); setError(null); }}
            aria-invalid={invalid}
            aria-describedby={invalid ? "login-error" : undefined}
          />
        </div>
        {invalid && !versus && errorMessage}
      </div>
    );
  }

  const errorMessage = error && <p id="login-error" className={s.error} role="alert">{error.message}</p>;

  return (
    <>
      <header className={s.header} style={paletteStyle(palette) as CSSProperties}>
        <Link href="/" className={s.brand}>
          recompiled
        </Link>

        <div className={s.headerEnd}>
          {sessionLogin && (
            <div className={s.session}>
              <Link href={`/${sessionLogin}`} prefetch={false}>@{sessionLogin}</Link>
              <form action="/api/auth/logout" method="post">
                <button type="submit" className={s.linkButton}>
                  sair
                </button>
              </form>
            </div>
          )}
          <fieldset className={s.modes}>
            <legend className="visually-hidden">O que você quer compilar?</legend>
            {([["solo", "Meu ano"], ["versus", "Versus"]] as const).map(([id, label]) => (
              <label key={id} className={s.mode}>
                <input
                  className="visually-hidden"
                  type="radio"
                  name="mode"
                  value={id}
                  checked={mode === id}
                  onChange={() => changeMode(id)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </div>
      </header>

      <form className={s.hero} style={paletteStyle(palette) as CSSProperties} onSubmit={submit} noValidate>
        <div className={s.intro}>
          {versus ? (
            <>
              <h1 className={s.title}>Seu <span>{year}</span>, lado a lado.</h1>
              <p className={s.lead}>
                <span className={s.fullLead}>Coloque dois perfis públicos do GitHub frente a frente: commits, maior sequência, linguagens e horários de pico no mesmo ano.</span>
                <span className={s.shortLead}>Dois perfis do GitHub, o mesmo ano, frente a frente.</span>
              </p>
            </>
          ) : (
            <>
              <h1 className={s.title}>Seu <span>{year}</span>, recompilado.</h1>
              <p className={s.lead}>
                <span className={s.fullLead}>
  Explore seus commits, contribuições, linguagens favoritas e horários produtivos em uma retrospectiva interativa.</span>
                <span className={s.shortLead}>Seu ano de código no GitHub em stories para compartilhar.</span>
              </p>
            </>
          )}
        </div>

        <div className={s.controls}>
          {versus ? (
            <div className={s.versus}>
              {loginField("versus-a", sessionLogin ? "Seu perfil" : "Primeiro perfil", first, setFirst, "seu-usuario")}
              <span className={s.vs} aria-hidden>vs</span>
              {loginField("versus-b", "Comparar com", second, setSecond, "outro-usuario")}
              {errorMessage}
            </div>
          ) : (
            !sessionLogin && loginField("login", "Usuário do GitHub", value, setValue, "seu-usuario")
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
          {versus ? (
            <>
              <div className={s.previewMeta}>
                <span>Prévia do versus</span>
                <span>{year}</span>
              </div>
              <div className={s.contender}>
                <span className={s.handle}>{previewHandle(first, "@você")}</span>
                <Cells key={`a-${mode}`} matrix={PREVIEW_GRID} size={PREVIEW_CELL} gap="var(--preview-gap)" animate stagger={3} />
              </div>
              <div className={s.divider} aria-hidden><span>vs</span></div>
              <div className={s.contender}>
                <span className={s.handle}>{previewHandle(second, "@outro-perfil")}</span>
                <Cells key={`b-${mode}`} matrix={RIVAL_GRID} size={PREVIEW_CELL} gap="var(--preview-gap)" animate stagger={3} />
              </div>
              <ul className={s.metrics} aria-label="O que entra na comparação">
                {VERSUS_METRICS.map(metric => <li key={metric}>{metric}</li>)}
              </ul>
            </>
          ) : (
            <>
              <div className={s.previewMeta}>
                <span>Prévia do tema</span>
                <span>{year}</span>
              </div>
              <Cells
                key={`solo-${mode}`}
                matrix={PREVIEW_GRID}
                size={PREVIEW_CELL}
                gap="var(--preview-gap)"
                animate
                stagger={3}
                label={`Prévia de ${year} em ${palettes[palette].label.toLowerCase()}`}
              />
              <dl className={s.stats}>
                <div>
                  <dt>commits</dt>
                  <dd>{integer(sample.commits)}</dd>
                </div>
                {sample.streak !== null && (
                  <div>
                    <dt>dias seguidos</dt>
                    <dd>{integer(sample.streak)}</dd>
                  </div>
                )}
                {sample.language && (
                  <div>
                    <dt>{sample.language.name}</dt>
                    <dd>{sample.language.percent}%</dd>
                  </div>
                )}
              </dl>
              <p className={s.sampleNote}>Números do perfil de exemplo.</p>
            </>
          )}
        </div>

        <div className={s.actions}>
          <button type="submit" className={s.submit} disabled={pending}>
            {pending ? "Carregando…" : versus ? "Comparar perfis" : sessionLogin ? `Ver o meu ${year}` : "Compilar meu ano"}
          </button>

          <div className={s.alt}>
            {!versus && !sessionLogin && canLogin && (
              <span>Tem repositórios privados? <a href={retrospectiveLoginPath(options)} onClick={rememberTimeZone}>Entre com o GitHub</a></span>
            )}
            {versus ? (
              <Link href={versusPath(DEMO_LOGIN, DEMO_LOGIN, year, undefined, palette)} prefetch={false}>Ver um versus de exemplo</Link>
            ) : (
              <Link href={retrospectivePath(DEMO_LOGIN, options)} prefetch={false}>Ver um exemplo</Link>
            )}
          </div>

          {loginError && <p className={s.notice} role="alert">{loginError}</p>}
        </div>
      </form>
    </>
  );
}
