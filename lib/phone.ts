/**
 * Máscara e normalização do WhatsApp no padrão (DD) 9 9999-9999.
 *
 * A regra que evita o bug clássico: formatamos SEMPRE a partir dos dígitos, e validamos
 * SEMPRE sobre os dígitos. Se você validar sobre a string mascarada, o `\D` do próximo
 * `replace` come os parênteses e o hífen que o próprio código acabou de inserir.
 *
 * Os "9 9999-9999" são 9 dígitos digitados, não um 9 literal seguido de 8 dígitos:
 * todo celular brasileiro começa com 9 desde 2016, e é isso que o padrão expressa.
 */

export function apenasDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** Normaliza para exatamente os 11 dígitos gravados no banco (DDD + 9 dígitos). */
export function paraDigitosWhatsapp(bruto: string): string {
  let d = apenasDigitos(bruto);
  // Colar "+55 86 9 9999-9999" traz o DDI; descartamos para não estourar os 11 dígitos.
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  return d.slice(0, 11);
}

export function mascaraWhatsapp(bruto: string): string {
  const d = paraDigitosWhatsapp(bruto);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 3) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
}

/** Apresentação: "86999991234" -> "(86) 9 9999-1234". */
export function formatarWhatsapp(digitos: string): string {
  return mascaraWhatsapp(digitos);
}
