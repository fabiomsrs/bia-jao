"use server";

import { redirect } from "next/navigation";

import { definirSessaoConvidado } from "@/lib/auth/session";
import { getDb } from "@/lib/firebase/admin";
import { guestIdPara } from "@/lib/guest";
import { paraDigitosWhatsapp } from "@/lib/phone";
import { rsvpSchema } from "@/lib/validation/rsvp";

export type EstadoRsvp = { erro?: string };

export async function confirmarPresenca(
  _estadoAnterior: EstadoRsvp,
  formData: FormData,
): Promise<EstadoRsvp> {
  // Normalizamos ANTES de validar: o cliente já manda os dígitos, mas o servidor não
  // confia no cliente. A máscara é só apresentação.
  const nome = String(formData.get("nome") ?? "").trim();
  const whatsapp = paraDigitosWhatsapp(String(formData.get("whatsapp") ?? ""));
  const vinculo = String(formData.get("vinculo") ?? "");

  const resultado = rsvpSchema.safeParse({ nome, whatsapp, vinculo });
  if (!resultado.success) {
    return { erro: resultado.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const { nome: nomeValido, whatsapp: whatsappValido, vinculo: vinculoValido } = resultado.data;

  // guestId determinístico: reconfirmar com o mesmo telefone cai no MESMO documento,
  // então não há duplicata nem janela de corrida entre ler e escrever.
  const guestId = guestIdPara(whatsappValido);
  const ref = getDb().collection("guests").doc(guestId);
  const agora = Date.now();

  const existente = await ref.get();
  if (existente.exists) {
    await ref.update({ nome: nomeValido, vinculo: vinculoValido, atualizadoEm: agora });
  } else {
    await ref.set({
      nome: nomeValido,
      whatsapp: whatsappValido,
      vinculo: vinculoValido,
      criadoEm: agora,
      atualizadoEm: agora,
    });
  }

  await definirSessaoConvidado(guestId);
  redirect("/presentes");
}
