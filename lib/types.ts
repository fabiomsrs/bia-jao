export const VINCULOS = ["noivo", "noiva", "amigo"] as const;
export type Vinculo = (typeof VINCULOS)[number];

export const VINCULO_LABEL: Record<Vinculo, string> = {
  noivo: "Família do noivo",
  noiva: "Família da noiva",
  amigo: "Amigo(a)",
};

/** guests/{guestId} — coleção privada, legível só pelo Admin SDK. */
export type Convidado = {
  nome: string;
  whatsapp: string; // 11 dígitos
  vinculo: Vinculo;
  criadoEm: number;
  atualizadoEm: number;
};

/**
 * A reserva sempre existe, com a mesma forma — nunca `null`.
 * Um par `null | Map` obrigaria as regras do Firestore a usar `get()` com default e
 * ternário, que é exatamente o tipo de regra que se depura por horas.
 */
export type Reserva = {
  liberado: boolean; // true = livre
  guestId: string; // opaco; "" quando livre
  nome: string; // nome de quem reservou — o telefone NUNCA é publicado
  ts: number;
};

/** gifts/{slug} — leitura pública (é o conteúdo da página), escrita negada. */
export type Presente = {
  nome: string;
  descricao: string;
  ordem: number;
  ativo: boolean;
  reserva: Reserva;
};

export const reservaLivre = (): Reserva => ({
  liberado: true,
  guestId: "",
  nome: "",
  ts: 0,
});

/** Presente como vem do Firestore: o ID do documento é o slug derivado do nome. */
export type PresenteComId = Presente & { id: string };
