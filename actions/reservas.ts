"use server";

import { lerSessaoConvidado } from "@/lib/auth/session";
import { MAX_RESERVAS_POR_CONVIDADO } from "@/lib/config";
import { getDb } from "@/lib/firebase/admin";
import { reservaLivre, type Reserva } from "@/lib/types";

export type ResultadoReserva = { ok: true } | { ok: false; erro: string };

type CodigoErro = "NAO_ENCONTRADO" | "JA_RESERVADO" | "NAO_AUTORIZADO" | "JA_LIVRE" | "LIMITE";

/**
 * Marcamos o código numa propriedade própria em vez de usar `instanceof`: o erro
 * atravessa o `runTransaction` do Admin SDK, e não queremos depender de a instância
 * da classe sobreviver intacta até o `catch`.
 */
function falha(codigo: CodigoErro): Error {
  return Object.assign(new Error(codigo), { __reserva: codigo });
}

function codigoDe(erro: unknown): CodigoErro | null {
  const c = (erro as { __reserva?: unknown })?.__reserva;
  return typeof c === "string" ? (c as CodigoErro) : null;
}

function mensagemDe(erro: unknown): string {
  switch (codigoDe(erro)) {
    case "NAO_ENCONTRADO":
      return "Esse presente não existe mais na lista.";
    case "JA_RESERVADO":
      return "Alguém reservou esse presente agora mesmo. A lista já foi atualizada.";
    case "NAO_AUTORIZADO":
      return "Você só pode liberar um presente que você mesmo reservou.";
    case "JA_LIVRE":
      return "Esse presente já está livre.";
    case "LIMITE":
      return `Você já reservou ${MAX_RESERVAS_POR_CONVIDADO} presentes. Libere algum para reservar outro.`;
    default:
      console.error("[reservas] falha inesperada:", erro);
      return "Não foi possível concluir agora. Tente de novo.";
  }
}

const LIVRE = () => ({ ...reservaLivre(), ts: Date.now() });

/** Reservar mexe em UM documento; a garantia contra double-booking vem do reler da transação. */
export async function reservar(giftId: string): Promise<ResultadoReserva> {
  const sessao = await lerSessaoConvidado();
  if (!sessao) {
    return { ok: false, erro: "Confirme sua presença antes de reservar um presente." };
  }

  const db = getDb();
  const giftRef = db.collection("gifts").doc(giftId);
  const guestRef = db.collection("guests").doc(sessao.guestId);

  try {
    // O limite é conferido FORA da transação porque transações do Firestore só aceitam
    // tx.get(docRef) — não aceitam queries. É trava antidano, não regra de negócio,
    // então perder a corrida de dois cliques simultâneos não importa.
    const meus = await db
      .collection("gifts")
      .where("reserva.guestId", "==", sessao.guestId)
      .get();
    const ativas = meus.docs.filter((d) => d.data().reserva?.liberado === false).length;
    if (ativas >= MAX_RESERVAS_POR_CONVIDADO) throw falha("LIMITE");

    await db.runTransaction(async (tx) => {
      const giftSnap = await tx.get(giftRef);
      if (!giftSnap.exists) throw falha("NAO_ENCONTRADO");

      const reserva = giftSnap.data()?.reserva as Reserva | undefined;
      if (!reserva || reserva.liberado !== true) throw falha("JA_RESERVADO");

      const guestSnap = await tx.get(guestRef);
      const nome = (guestSnap.data()?.nome as string | undefined) ?? "Convidado";

      tx.update(giftRef, {
        reserva: { liberado: false, guestId: sessao.guestId, nome, ts: Date.now() },
      });
    });
  } catch (erro) {
    return { ok: false, erro: mensagemDe(erro) };
  }

  return { ok: true };
}

/** Liberar confere o `guestId` da reserva contra a sessão — nome/telefone nunca provam nada. */
export async function liberar(giftId: string): Promise<ResultadoReserva> {
  const sessao = await lerSessaoConvidado();
  if (!sessao) {
    return { ok: false, erro: "Confirme sua presença antes de mexer nos presentes." };
  }

  const db = getDb();
  const giftRef = db.collection("gifts").doc(giftId);

  try {
    await db.runTransaction(async (tx) => {
      const giftSnap = await tx.get(giftRef);
      if (!giftSnap.exists) throw falha("NAO_ENCONTRADO");

      const reserva = giftSnap.data()?.reserva as Reserva | undefined;
      if (!reserva) throw falha("NAO_ENCONTRADO");
      if (reserva.liberado === true) throw falha("JA_LIVRE");
      if (reserva.guestId !== sessao.guestId) throw falha("NAO_AUTORIZADO");

      tx.update(giftRef, { reserva: LIVRE() });
    });
  } catch (erro) {
    return { ok: false, erro: mensagemDe(erro) };
  }

  return { ok: true };
}

/** Trocar = liberar A + reservar B na MESMA transação: ou os dois valem, ou nenhum. */
export async function trocar(deGiftId: string, paraGiftId: string): Promise<ResultadoReserva> {
  const sessao = await lerSessaoConvidado();
  if (!sessao) {
    return { ok: false, erro: "Confirme sua presença antes de mexer nos presentes." };
  }
  if (deGiftId === paraGiftId) return { ok: true };

  const db = getDb();
  const deRef = db.collection("gifts").doc(deGiftId);
  const paraRef = db.collection("gifts").doc(paraGiftId);
  const guestRef = db.collection("guests").doc(sessao.guestId);

  try {
    await db.runTransaction(async (tx) => {
      // Todo tx.get vem antes de qualquer tx.update — exigência do Firestore.
      const deSnap = await tx.get(deRef);
      const paraSnap = await tx.get(paraRef);
      const guestSnap = await tx.get(guestRef);

      if (!deSnap.exists || !paraSnap.exists) throw falha("NAO_ENCONTRADO");

      const reservaDe = deSnap.data()?.reserva as Reserva | undefined;
      if (!reservaDe || reservaDe.guestId !== sessao.guestId) throw falha("NAO_AUTORIZADO");

      const reservaPara = paraSnap.data()?.reserva as Reserva | undefined;
      if (!reservaPara || reservaPara.liberado !== true) throw falha("JA_RESERVADO");

      const nome = (guestSnap.data()?.nome as string | undefined) ?? "Convidado";
      const ts = Date.now();

      tx.update(deRef, { reserva: { ...reservaLivre(), ts } });
      tx.update(paraRef, {
        reserva: { liberado: false, guestId: sessao.guestId, nome, ts },
      });
    });
  } catch (erro) {
    return { ok: false, erro: mensagemDe(erro) };
  }

  return { ok: true };
}
