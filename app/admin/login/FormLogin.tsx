"use client";

import { useActionState } from "react";

import { entrar, type EstadoFormulario } from "@/app/admin/actions";

const INICIAL: EstadoFormulario = {};

export function FormLogin() {
  const [estado, acao, pendente] = useActionState(entrar, INICIAL);

  return (
    <form action={acao} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-tinta-800">Senha do painel</span>
        <input
          name="senha"
          type="password"
          required
          autoFocus
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-areia-300 bg-white px-3 py-2 text-sm text-tinta-900 outline-none focus:border-terra-500"
        />
      </label>

      {estado.erro ? (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.erro}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pendente}
        className="w-full rounded-full bg-terra-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-terra-700 disabled:opacity-60"
      >
        {pendente ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
