"use server";

import { timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  definirSessaoAdmin,
  encerrarSessaoAdmin,
  exigirAdmin,
} from "@/lib/auth/session";
import { getDb } from "@/lib/firebase/admin";
import { slug } from "@/lib/slug";
import { reservaLivre } from "@/lib/types";

export type EstadoFormulario = { erro?: string; ok?: string };

// ---------------------------------------------------------------- rate limit

/**
 * Em memória, por instância. Na Vercel isso significa que cada instância tem seu
 * próprio contador — não é à prova de distribuído, mas encarece muito o brute-force
 * para o que custaria proteger de verdade.
 */
const tentativas = new Map<string, { n: number; ate: number }>();
const MAX_TENTATIVAS = 8;
const JANELA_MS = 10 * 60 * 1000;
const ATRASO_FALHA_MS = 400;

async function ipAtual(): Promise<string> {
  const cabecalhos = await headers();
  return cabecalhos.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
}

/** timingSafeEqual LANÇA quando os tamanhos divergem — por isso comparamos antes. */
function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// --------------------------------------------------------------------- login

export async function entrar(_anterior: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const ip = await ipAtual();
  const agora = Date.now();
  const registro = tentativas.get(ip);

  if (registro && registro.n >= MAX_TENTATIVAS && agora < registro.ate) {
    const minutos = Math.ceil((registro.ate - agora) / 60000);
    return { erro: `Muitas tentativas. Tente de novo em ${minutos} min.` };
  }

  const esperada = process.env.ADMIN_PASSWORD;
  if (!esperada) {
    return { erro: "ADMIN_PASSWORD não está configurada no servidor." };
  }

  if (!iguais(String(formData.get("senha") ?? ""), esperada)) {
    const vigente = registro && agora < registro.ate ? registro : { n: 0, ate: agora + JANELA_MS };
    tentativas.set(ip, { n: vigente.n + 1, ate: vigente.ate });
    await new Promise((resolver) => setTimeout(resolver, ATRASO_FALHA_MS));
    return { erro: "Senha incorreta." };
  }

  tentativas.delete(ip);
  await definirSessaoAdmin();
  redirect("/admin");
}

export async function sair(): Promise<void> {
  await encerrarSessaoAdmin();
  redirect("/admin/login");
}

// ----------------------------------------------------------- CRUD de presentes

export async function adicionarPresente(
  _anterior: EstadoFormulario,
  formData: FormData,
): Promise<EstadoFormulario> {
  await exigirAdmin();

  const nome = String(formData.get("nome") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim();
  if (nome.length === 0) return { erro: "Informe o nome do presente." };
  if (nome.length > 120) return { erro: "Nome muito longo." };

  const db = getDb();
  const id = slug(nome);
  const ref = db.collection("gifts").doc(id);

  // `set` no mesmo ID sobrescreveria uma reserva existente — é justamente o que não queremos.
  const existente = await ref.get();
  if (existente.exists) {
    return { erro: "Já existe um presente com esse nome." };
  }

  const todos = await db.collection("gifts").get();
  const maiorOrdem = todos.docs.reduce(
    (maior, doc) => Math.max(maior, Number(doc.data().ordem ?? 0)),
    0,
  );

  await ref.set({
    nome,
    descricao,
    ordem: maiorOrdem + 10,
    ativo: true,
    reserva: reservaLivre(),
  });

  return { ok: `"${nome}" entrou na lista.` };
}

export async function removerPresente(formData: FormData): Promise<void> {
  await exigirAdmin();
  const id = String(formData.get("id") ?? "");
  if (id.length > 0) await getDb().collection("gifts").doc(id).delete();
}

/** Libera a reserva pelo painel — o caminho de socorro quando alguém reserva por engano. */
export async function liberarReservaComoAdmin(formData: FormData): Promise<void> {
  await exigirAdmin();
  const id = String(formData.get("id") ?? "");
  if (id.length === 0) return;
  await getDb()
    .collection("gifts")
    .doc(id)
    .update({ reserva: { ...reservaLivre(), ts: Date.now() } });
}
