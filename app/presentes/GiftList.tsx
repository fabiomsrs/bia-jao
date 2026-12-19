"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";

import { liberar, reservar, trocar, type ResultadoReserva } from "@/actions/reservas";
import { COLECAO_PRESENTES, getClientDb } from "@/lib/firebase/client";
import type { PresenteComId } from "@/lib/types";

type Props = {
  /** guestId da sessão, ou null para quem não confirmou presença ainda. */
  meuGuestId: string | null;
  nomeConvidado: string | null;
};

type Aviso = { tipo: "erro" | "ok"; texto: string } | null;

export function GiftList({ meuGuestId, nomeConvidado }: Props) {
  const [presentes, setPresentes] = useState<PresenteComId[] | null>(null);
  const [falhaAoCarregar, setFalhaAoCarregar] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [emAndamento, setEmAndamento] = useState<string | null>(null);
  /** GiftId que o convidado escolheu liberar ao trocar por outro. */
  const [trocaDe, setTrocaDe] = useState<string | null>(null);

  useEffect(() => {
    let cancelar: (() => void) | undefined;

    // `getClientDb()` também pode falhar (config NEXT_PUBLIC_* faltando no deploy).
    // Sem o try/catch, o erro só apareceria no console e a tela ficaria presa em
    // "Carregando a lista..." para sempre, sem dizer nada a quem está olhando.
    try {
      const db = getClientDb();
      // O retorno é o unsubscribe: sem ele, o StrictMode do dev cria dois listeners
      // e a lista passa a receber eventos duplicados.
      cancelar = onSnapshot(
        collection(db, COLECAO_PRESENTES),
        (snap) => {
          setPresentes(
            snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<PresenteComId, "id">) })),
          );
          setFalhaAoCarregar(null);
        },
        (erro) => setFalhaAoCarregar(erro.message),
      );
    } catch (erro) {
      // `setState` direto no corpo do efeito dispara um render em cascata dentro do
      // mesmo commit (regra react-hooks/set-state-in-effect). Reportar num microtask
      // deixa esta falha no mesmo trilho assíncrono dos callbacks do `onSnapshot`.
      queueMicrotask(() =>
        setFalhaAoCarregar(erro instanceof Error ? erro.message : "Falha ao iniciar o Firebase."),
      );
    }

    return () => cancelar?.();
  }, []);

  const ordenados = useMemo(
    () => presentes?.slice().sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0)) ?? null,
    [presentes],
  );

  const minhasReservas = useMemo(
    () => ordenados?.filter((p) => p.reserva.guestId === meuGuestId && meuGuestId !== null) ?? [],
    [ordenados, meuGuestId],
  );

  /** Ao trocar, tudo que não for o item liberado fica desabilitado. */
  const travado = trocaDe !== null;

  async function executar(id: string, fn: () => Promise<ResultadoReserva>, sucesso: string) {
    setEmAndamento(id);
    setAviso(null);
    try {
      const resultado = await fn();
      setAviso(resultado.ok ? { tipo: "ok", texto: sucesso } : { tipo: "erro", texto: resultado.erro });
      if (resultado.ok) setTrocaDe(null);
    } catch {
      // A lista é atualizada pelo onSnapshot de qualquer forma.
      setAviso({ tipo: "erro", texto: "Não foi possível concluir agora. Tente de novo." });
    } finally {
      setEmAndamento(null);
    }
  }

  if (falhaAoCarregar) {
    return (
      <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
        <p>Não foi possível carregar a lista. Recarregue a página.</p>
        {/* O detalhe cru ajuda o casal a perceber um deploy sem as variáveis NEXT_PUBLIC_*. */}
        <p className="mt-1 text-xs text-red-700/70">{falhaAoCarregar}</p>
      </div>
    );
  }

  if (!ordenados) {
    return <p className="py-10 text-center text-sm text-tinta-700">Carregando a lista...</p>;
  }

  return (
    <div className="space-y-4">
      {!meuGuestId ? (
        <div className="rounded-2xl border border-areia-200 bg-white px-5 py-4">
          <p className="text-sm text-tinta-800">
            Você está só olhando. Para reservar, confirme sua presença primeiro.
          </p>
          <Link
            href="/"
            className="mt-3 inline-block rounded-full bg-terra-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-terra-700"
          >
            Confirmar presença
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-areia-200 bg-white px-5 py-4">
          <p className="text-sm text-tinta-800">
            Olá, <span className="font-semibold">{nomeConvidado}</span>. Você reservou{" "}
            <span className="font-semibold">{minhasReservas.length}</span>{" "}
            {minhasReservas.length === 1 ? "presente" : "presentes"}.
          </p>
        </div>
      )}

      {travado ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-terra-500/40 bg-areia-100 px-5 py-4">
          <p className="text-sm text-tinta-800">
            Escolha um presente <strong>livre</strong> para trocar.
          </p>
          <button
            type="button"
            onClick={() => setTrocaDe(null)}
            className="rounded-full border border-areia-300 bg-white px-4 py-1.5 text-sm font-medium text-tinta-800 transition hover:border-terra-400"
          >
            Cancelar troca
          </button>
        </div>
      ) : null}

      {aviso ? (
        <p
          role="alert"
          className={`rounded-xl px-4 py-3 text-sm ${
            aviso.tipo === "erro" ? "bg-red-50 text-red-700" : "bg-oliva-500/15 text-oliva-600"
          }`}
        >
          {aviso.texto}
        </p>
      ) : null}

      <ul className="space-y-3">
        {ordenados.map((presente) => {
          const livre = presente.reserva.liberado;
          const meu = meuGuestId !== null && presente.reserva.guestId === meuGuestId;
          const ocupado = emAndamento === presente.id;

          return (
            <li
              key={presente.id}
              className={`rounded-2xl border bg-white px-5 py-4 transition ${
                livre ? "border-areia-200" : "border-areia-200 bg-areia-50"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p
                    className={`font-medium ${livre ? "text-tinta-900" : "text-tinta-700/70 line-through"}`}
                  >
                    {presente.nome}
                  </p>
                  {presente.descricao ? (
                    <p className="mt-0.5 text-sm text-tinta-700">{presente.descricao}</p>
                  ) : null}
                  {!livre ? (
                    <p className="mt-1.5 text-sm text-terra-600">
                      {meu ? "Reservado por você" : `Reservado por ${presente.reserva.nome}`}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  {livre ? (
                    <button
                      type="button"
                      // Em modo de troca, o item que será liberado não pode ser o destino.
                      disabled={!meuGuestId || ocupado || presente.id === trocaDe}
                      onClick={() => {
                        if (!trocaDe) {
                          void executar(presente.id, () => reservar(presente.id), "Presente reservado!");
                        } else {
                          void executar(
                            presente.id,
                            () => trocar(trocaDe, presente.id),
                            "Troca concluída!",
                          );
                        }
                      }}
                      className="rounded-full bg-terra-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-terra-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {ocupado ? "..." : trocaDe ? "Trocar por este" : "Reservar"}
                    </button>
                  ) : meu ? (
                    <>
                      {!travado ? (
                        <button
                          type="button"
                          disabled={ocupado}
                          onClick={() => setTrocaDe(presente.id)}
                          className="rounded-full border border-areia-300 bg-white px-4 py-2 text-sm font-medium text-tinta-800 transition hover:border-terra-400 disabled:opacity-50"
                        >
                          Trocar
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={ocupado || (travado && presente.id !== trocaDe)}
                        onClick={() =>
                          void executar(presente.id, () => liberar(presente.id), "Presente liberado.")
                        }
                        className="rounded-full border border-areia-300 bg-white px-4 py-2 text-sm font-medium text-tinta-800 transition hover:border-terra-400 disabled:opacity-50"
                      >
                        {ocupado ? "..." : "Liberar"}
                      </button>
                    </>
                  ) : (
                    <span className="rounded-full bg-areia-100 px-3 py-1 text-xs font-medium text-tinta-700">
                      Indisponível
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
