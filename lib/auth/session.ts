import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Sessões em cookie assinado com HMAC. Sem dependência externa (nada de jsonwebtoken
 * para guardar dois campos) e sem estado no servidor.
 *
 * `cookies()` é assíncrono no Next 16, e escrita só é permitida em Server Action.
 */

const COOKIE_CONVIDADO = "convidado";
const COOKIE_ADMIN = "admin";

const SEGREDO_CONVIDADO = "convidado";
const SEGREDO_ADMIN = "admin";

const DURACAO_CONVIDADO_S = 60 * 60 * 24 * 60; // 60 dias — cobre o período até a festa
const DURACAO_ADMIN_S = 60 * 60 * 12; // 12 horas

function segredo(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET não definida. Veja a seção Variáveis de ambiente no README.");
  return s;
}

/** A chave recebe o propósito no nome, para que um token de convidado não valha como admin. */
function assinar(payloadB64: string, proposito: string): string {
  const mac = createHmac("sha256", `${segredo()}:${proposito}`)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${mac}`;
}

function abrir(token: string | undefined, proposito: string): Record<string, unknown> | null {
  if (!token) return null;

  const ponto = token.lastIndexOf(".");
  if (ponto <= 0) return null;

  const payloadB64 = token.slice(0, ponto);
  const mac = token.slice(ponto + 1);
  const esperado = createHmac("sha256", `${segredo()}:${proposito}`)
    .update(payloadB64)
    .digest("base64url");

  // timingSafeEqual LANÇA se os tamanhos divergem — por isso o tamanho é checado antes.
  if (mac.length !== esperado.length) return null;
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(esperado))) return null;

  try {
    const dados = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
    if (!dados || typeof dados !== "object") return null;
    if (typeof dados.exp !== "number" || Date.now() > dados.exp) return null;
    return dados as Record<string, unknown>;
  } catch {
    return null;
  }
}

function empacotar(dados: Record<string, unknown>, duracaoS: number, proposito: string): string {
  const payload = Buffer.from(
    JSON.stringify({ ...dados, exp: Date.now() + duracaoS * 1000 }),
  "utf8",
  ).toString("base64url");
  return assinar(payload, proposito);
}

const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// ---------------------------------------------------------------- convidado

export async function definirSessaoConvidado(guestId: string): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_CONVIDADO, empacotar({ guestId }, DURACAO_CONVIDADO_S, SEGREDO_CONVIDADO), {
    ...OPCOES_COOKIE,
    maxAge: DURACAO_CONVIDADO_S,
  });
}

export async function lerSessaoConvidado(): Promise<{ guestId: string } | null> {
  const jar = await cookies();
  const dados = abrir(jar.get(COOKIE_CONVIDADO)?.value, SEGREDO_CONVIDADO);
  if (!dados || typeof dados.guestId !== "string" || dados.guestId.length === 0) return null;
  return { guestId: dados.guestId };
}

// ------------------------------------------------------------------- admin

export async function definirSessaoAdmin(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE_ADMIN, empacotar({ admin: true }, DURACAO_ADMIN_S, SEGREDO_ADMIN), {
    ...OPCOES_COOKIE,
    maxAge: DURACAO_ADMIN_S,
  });
}

export async function encerrarSessaoAdmin(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE_ADMIN);
}

export async function temSessaoAdmin(): Promise<boolean> {
  const jar = await cookies();
  const dados = abrir(jar.get(COOKIE_ADMIN)?.value, SEGREDO_ADMIN);
  return dados?.admin === true;
}

/** Portão do painel. Toda Server Action do admin chama isto antes de tocar no banco. */
export async function exigirAdmin(): Promise<void> {
  if (!(await temSessaoAdmin())) redirect("/admin/login");
}
