"use client";

import { useEffect, useRef } from "react";
import { useActionState } from "react";

import { adicionarPresente, type EstadoFormulario } from "@/app/admin/actions";

const INICIAL: EstadoFormulario = {};

export function FormPresente() {
  const [estado, acao, pendente] = useActionState(adicionarPresente, INICIAL);
  const formulario = useRef<HTMLFormElement>(null);

  // Depois de adicionar, limpar os campos para o próximo item.
  useEffect(() => {
    if (estado.ok) formulario.current?.reset();
  }, [estado]);

  return (
    <form ref={formulario} action={acao} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
        <label className="block">
          <span className="text-xs font-medium text-tinta-700">Presente</span>
          <input
            name="nome"
            required
            maxLength={120}
            placeholder="Air fryer"
            className="mt-1 w-full rounded-lg border border-areia-300 bg-white px-3 py-2 text-sm text-tinta-900 outline-none focus:border-terra-500"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-tinta-700">Detalhe (opcional)</span>
          <input
            name="descricao"
            maxLength={160}
            placeholder="Marca, tamanho, cor..."
            className="mt-1 w-full rounded-lg border border-areia-300 bg-white px-3 py-2 text-sm text-tinta-900 outline-none focus:border-terra-500"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pendente}
          className="rounded-full bg-terra-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-terra-700 disabled:opacity-60"
        >
          {pendente ? "Adicionando..." : "Adicionar presente"}
        </button>
        {estado.erro ? (
          <p role="alert" className="text-sm text-red-700">
            {estado.erro}
          </p>
        ) : null}
        {estado.ok ? <p className="text-sm text-oliva-600">{estado.ok}</p> : null}
      </div>
    </form>
  );
}
