import { z } from "zod";
import { VINCULOS } from "@/lib/types";

/**
 * Fonte única de verdade do formato do WhatsApp, usada pelo formulário e pela Server Action.
 * O schema valida os DÍGITOS já normalizados (nunca a string mascarada) — ver lib/phone.ts.
 */
export const whatsappDigitos = z
  .string()
  .regex(/^[0-9]{11}$/, "Informe o número completo: (DD) 9 9999-9999")
  .refine((v) => Number(v.slice(0, 2)) >= 11, "DDD inválido")
  .refine((v) => v.charAt(2) === "9", "O número deve começar com 9");

export const rsvpSchema = z.object({
  nome: z.string().min(1, "Informe seu nome").max(80, "Nome muito longo"),
  whatsapp: whatsappDigitos,
  vinculo: z.enum(VINCULOS, { error: "Escolha uma opção" }),
});

export type RsvpInput = z.infer<typeof rsvpSchema>;
