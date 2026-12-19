import "server-only";

import { getDb } from "@/lib/firebase/admin";
import type { Convidado, Presente, PresenteComId } from "@/lib/types";

/**
 * Leituras do servidor via Admin SDK.
 *
 * `guests` é privado (as rules negam tudo ao cliente), então qualquer leitura de
 * convidado passa por aqui. `gifts` também é lido pelo cliente para o tempo real;
 * esta versão serve às telas que renderizam no servidor.
 */

export async function buscarConvidado(guestId: string): Promise<Convidado | null> {
  const snap = await getDb().collection("guests").doc(guestId).get();
  return snap.exists ? (snap.data() as Convidado) : null;
}

export type ConvidadoListado = Convidado & { guestId: string };

export async function listarConvidados(): Promise<ConvidadoListado[]> {
  const snap = await getDb().collection("guests").get();
  return snap.docs
    .map((doc) => ({ guestId: doc.id, ...(doc.data() as Convidado) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function listarPresentes(): Promise<PresenteComId[]> {
  const snap = await getDb().collection("gifts").get();
  return snap.docs
    .map((doc) => ({ id: doc.id, ...(doc.data() as Presente) }))
    .filter((presente) => presente.ativo !== false)
    .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
}
