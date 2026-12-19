import Link from "next/link";

import {
  liberarReservaComoAdmin,
  removerPresente,
  sair,
} from "@/app/admin/actions";
import { FormPresente } from "@/app/admin/FormPresente";
import { exigirAdmin } from "@/lib/auth/session";
import { listarConvidados, listarPresentes } from "@/lib/dados";
import { EVENTO } from "@/lib/event";
import { formatarWhatsapp } from "@/lib/phone";
import { VINCULO_LABEL, VINCULOS } from "@/lib/types";

// Lê cookie, Admin SDK e dados que mudam — nunca pode ser pré-renderizada no build.
export const dynamic = "force-dynamic";

export default async function Painel() {
  await exigirAdmin();

  const [convidados, presentes] = await Promise.all([listarConvidados(), listarPresentes()]);

  const reservasPorConvidado = new Map<string, string[]>();
  for (const presente of presentes) {
    const { liberado, guestId } = presente.reserva;
    if (liberado || guestId.length === 0) continue;
    reservasPorConvidado.set(guestId, [
      ...(reservasPorConvidado.get(guestId) ?? []),
      presente.nome,
    ]);
  }

  const livres = presentes.filter((p) => p.reserva.liberado).length;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-tinta-900">
            Painel do chá
          </h1>
          <p className="mt-1 text-sm text-tinta-700">
            {EVENTO.casal} · {EVENTO.dataCompleta}
          </p>
        </div>
        <form action={sair}>
          <button
            type="submit"
            className="rounded-full border border-areia-300 bg-white px-4 py-2 text-sm font-medium text-tinta-800 transition hover:border-terra-400"
          >
            Sair
          </button>
        </form>
      </header>

      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Indicador rotulo="Confirmados" valor={convidados.length} />
        {VINCULOS.map((vinculo) => (
          <Indicador
            key={vinculo}
            rotulo={VINCULO_LABEL[vinculo]}
            valor={convidados.filter((c) => c.vinculo === vinculo).length}
          />
        ))}
      </section>

      <section className="mt-6 rounded-2xl border border-areia-200 bg-white px-4 py-2">
        <p className="text-sm text-tinta-800">
          <span className="font-semibold">{livres}</span> de{" "}
          <span className="font-semibold">{presentes.length}</span> presentes ainda livres ·{" "}
          <span className="font-semibold">{presentes.length - livres}</span> reservados
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-tinta-900">Quem confirmou</h2>
        {convidados.length === 0 ? (
          <p className="mt-3 text-sm text-tinta-700">Ninguém confirmou presença ainda.</p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-areia-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-areia-50 text-left text-xs font-semibold tracking-wide text-tinta-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">Vínculo</th>
                  <th className="px-4 py-3">Reservou</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-areia-200">
                {convidados.map((convidado) => {
                  const reservados = reservasPorConvidado.get(convidado.guestId) ?? [];
                  return (
                    <tr key={convidado.guestId}>
                      <td className="px-4 py-3 font-medium text-tinta-900">{convidado.nome}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-tinta-800">
                        {formatarWhatsapp(convidado.whatsapp)}
                      </td>
                      <td className="px-4 py-3 text-tinta-800">
                        {VINCULO_LABEL[convidado.vinculo]}
                      </td>
                      <td className="px-4 py-3 text-tinta-700">
                        {reservados.length === 0 ? "—" : reservados.join(", ")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-tinta-900">Presentes</h2>

        <div className="mt-3 space-y-2">
          {presentes.map((presente) => {
            const livre = presente.reserva.liberado;
            return (
              <div
                key={presente.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-areia-200 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-tinta-900">{presente.nome}</p>
                  {presente.descricao ? (
                    <p className="text-xs text-tinta-700">{presente.descricao}</p>
                  ) : null}
                  <p className="mt-0.5 text-xs text-tinta-700">
                    {livre ? "Livre" : `Reservado por ${presente.reserva.nome}`}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {!livre ? (
                    <form action={liberarReservaComoAdmin}>
                      <input type="hidden" name="id" value={presente.id} />
                      <button
                        type="submit"
                        className="rounded-full border border-areia-300 bg-white px-3 py-1.5 text-xs font-medium text-tinta-800 transition hover:border-terra-400"
                      >
                        Liberar
                      </button>
                    </form>
                  ) : null}
                  <form action={removerPresente}>
                    <input type="hidden" name="id" value={presente.nome} />
                    <button
                      type="submit"
                      className="rounded-full border border-areia-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 transition hover:border-red-400"
                    >
                      Remover
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-tinta-900">Adicionar presente</h2>
        <div className="mt-3 rounded-2xl border border-areia-200 bg-white p-5">
          <FormPresente />
        </div>
      </section>

      <footer className="mt-12 text-center">
        <Link
          href="/"
          className="text-sm font-medium text-terra-600 underline-offset-4 transition hover:underline"
        >
          Ver a página dos convidados
        </Link>
      </footer>
    </main>
  );
}

function Indicador({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="rounded-2xl border border-areia-200 bg-white px-4 py-3">
      <p className="text-2xl font-semibold text-tinta-900">{valor}</p>
      <p className="mt-0.5 text-xs text-tinta-700">{rotulo}</p>
    </div>
  );
}
