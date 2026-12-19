"use client";

import { paraDigitosWhatsapp, mascaraWhatsapp } from "@/lib/phone";

type Props = {
  /** Valor controlado, sempre em DÍGITOS (o que vai para o banco). */
  value: string;
  onChange: (digitos: string) => void;
  id?: string;
  name?: string;
  comErro?: boolean;
};

/**
 * O componente guarda dígitos e só exibe a máscara. Toda ida e volta passa por
 * `paraDigitosWhatsapp`/`mascaraWhatsapp`, então o valor nunca depende de como a
 * string mascarada foi editada — é o que evita o bug de o `\D` comer os separadores
 * que o próprio código acabou de inserir.
 */
export function WhatsappInput({
  value,
  onChange,
  id = "whatsapp",
  name = "whatsapp",
  comErro = false,
}: Props) {
  return (
    <input
      id={id}
      name={name}
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      placeholder="(86) 9 9999-9999"
      aria-invalid={comErro || undefined}
      value={mascaraWhatsapp(value)}
      onChange={(evento) => onChange(paraDigitosWhatsapp(evento.target.value))}
      onBlur={(evento) => onChange(paraDigitosWhatsapp(evento.target.value))}
      className={`w-full rounded-xl border bg-white px-4 py-3 text-lg tabular-nums outline-none transition
        focus:border-terra-500 focus:ring-2 focus:ring-terra-500/25
        ${comErro ? "border-red-400" : "border-areia-300"}`}
    />
  );
}
