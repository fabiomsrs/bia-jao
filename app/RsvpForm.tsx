"use client";

import { useActionState, useState } from "react";

import { confirmarPresenca, type EstadoRsvp } from "@/actions/rsvp";
import { WhatsappInput } from "@/components/WhatsappInput";
import { VINCULOS, VINCULO_LABEL } from "@/lib/types";

const ESTADO_INICIAL: EstadoRsvp = {};

export function RsvpForm() {
  const [estado, enviar, pendente] = useActionState(confirmarPresenca, ESTADO_INICIAL);
  const [whatsapp, setWhatsapp] = useState("");

  // Dica local só para o usuário; quem decide é o servidor (lib/validation/rsvp.ts).
  const incompleto = whatsapp.length > 0 && whatsapp.length < 11;

  return (
    <form action={enviar} className="space-y-5">
      <div>
        <label htmlFor="nome" className="mb-1.5 block text-sm font-medium text-tinta-800">
          Seu nome
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          required
          maxLength={80}
          autoComplete="name"
          placeholder="Como você quer ser chamado(a)"
          className="w-full rounded-xl border border-areia-300 bg-white px-4 py-3 text-lg outline-none transition focus:border-terra-500 focus:ring-2 focus:ring-terra-500/25"
        />
      </div>

      <div>
        <label htmlFor="whatsapp" className="mb-1.5 block text-sm font-medium text-tinta-800">
          WhatsApp
        </label>
        <WhatsappInput value={whatsapp} onChange={setWhatsapp} comErro={incompleto} />
        <p className="mt-1.5 text-sm text-tinta-700">
          {incompleto
            ? "Faltam dígitos — o formato é (DD) 9 9999-9999."
            : "Usamos seu número para identificar suas reservas na lista de presentes."}
        </p>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-tinta-800">Você é...</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {VINCULOS.map((vinculo) => (
            <label
              key={vinculo}
              className="flex cursor-pointer items-center justify-center rounded-xl border border-areia-300 bg-white px-4 py-3 text-center text-sm font-medium text-tinta-800 transition hover:border-terra-400 has-[:checked]:border-terra-500 has-[:checked]:bg-areia-100 has-[:checked]:text-terra-700 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-terra-500/40"
            >
              <input
                type="radio"
                name="vinculo"
                value={vinculo}
                required
                className="sr-only"
              />
              {VINCULO_LABEL[vinculo]}
            </label>
          ))}
        </div>
      </fieldset>

      {estado.erro ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {estado.erro}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pendente}
        className="w-full rounded-full bg-terra-600 px-6 py-3.5 text-base font-semibold text-white transition hover:bg-terra-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pendente ? "Confirmando..." : "Confirmar presença"}
      </button>
    </form>
  );
}
