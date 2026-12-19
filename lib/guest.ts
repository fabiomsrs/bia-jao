import "server-only";

import { createHmac } from "node:crypto";

/**
 * Identidade do convidado, derivada do telefone.
 *
 * HMAC com o segredo do servidor em vez de `sha256(telefone + segredo)`: as duas são
 * igualmente irreversíveis sem o segredo, mas HMAC é o primitivo correto (evita
 * preocupação com length-extension) e o rótulo separa domínios de uso.
 *
 * Duas propriedades que vêm de graça:
 *
 * 1. É determinístico, então duas abas do mesmo convidado convergem para o mesmo
 *    documento. Deduplicar por query deixaria uma janela de corrida entre o SELECT
 *    e o INSERT; aqui não existe corrida nenhuma.
 * 2. É opaco. O guestId aparece nos documentos PÚBLICOS de `gifts`, mas quem lê não
 *    consegue voltar ao telefone sem o segredo — e o segredo é server-only.
 *
 * O guestId NÃO é credencial: quem autoriza é o cookie assinado (lib/auth/session.ts).
 */
export function guestIdPara(whatsappDigitos: string): string {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo) throw new Error("SESSION_SECRET não definida.");
  return createHmac("sha256", segredo)
    .update(`convidado:${whatsappDigitos}`)
    .digest("hex")
    .slice(0, 24);
}
