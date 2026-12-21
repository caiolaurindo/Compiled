import "server-only";
import { cookies } from "next/headers";

/**
 * Sessão guardada num cookie httpOnly, criptografada com AES-GCM.
 * Guarda o token OAuth e o login de quem entrou.
 */
export const SESSION_COOKIE = "compiled_session";
export const STATE_COOKIE = "compiled_oauth_state";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 dias

export interface Session {
  token: string;
  login: string;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

async function key(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET não configurado (mínimo 32 caracteres; gere com openssl rand -base64 32).");
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(secret));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const b64 = (buf: Uint8Array) => Buffer.from(buf).toString("base64url");
const unb64 = (s: string) => new Uint8Array(Buffer.from(s, "base64url"));

export async function sealSession(session: Session): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key(), enc.encode(JSON.stringify(session))));
  return `${b64(iv)}.${b64(data)}`;
}

export async function unsealSession(value: string | undefined): Promise<Session | null> {
  if (!value) return null;
  try {
    const [iv, data] = value.split(".");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await key(), unb64(data));
    const parsed = JSON.parse(dec.decode(plain)) as Session;
    return parsed.token && parsed.login ? parsed : null;
  } catch {
    return null;
  }
}

/** Sessão da requisição atual (em páginas e rotas). */
export async function getSession(): Promise<Session | null> {
  if (!process.env.SESSION_SECRET) return null;
  const jar = await cookies();
  return unsealSession(jar.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: MAX_AGE,
};
