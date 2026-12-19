import Link from "next/link";

import { RsvpForm } from "@/app/RsvpForm";
import { EventInfo } from "@/components/EventInfo";
import { lerSessaoConvidado } from "@/lib/auth/session";
import { buscarConvidado } from "@/lib/dados";

// Lê cookie de sessão, então nunca pode ser pré-renderizada no build.
export const dynamic = "force-dynamic";

export default async function Home() {
  const sessao = await lerSessaoConvidado();
  const convidado = sessao ? await buscarConvidado(sessao.guestId) : null;

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12 sm:py-16">
      <EventInfo />

      <section className="mt-12">
        <h2 className="text-center text-lg font-semibold text-tinta-900">
          Confirmação de presença
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-center text-sm text-tinta-700">
          Ao confirmar, você já segue para a lista de presentes e pode reservar o que quiser.
        </p>

        {convidado ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-oliva-500/30 bg-oliva-500/10 px-5 py-4">
            <p className="text-sm text-tinta-800">
              <span className="font-semibold">{convidado.nome}</span>, sua presença está
              confirmada.
            </p>
            <Link
              href="/presentes"
              className="rounded-full bg-oliva-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-oliva-500"
            >
              Ver a lista de presentes
            </Link>
          </div>
        ) : null}

        <div className="mt-8 rounded-2xl border border-areia-200 bg-white p-5 shadow-sm sm:p-7">
          <RsvpForm />
        </div>
      </section>

      <footer className="mt-14 text-center text-xs text-tinta-700/80">
        {convidado
          ? "Confirmar de novo atualiza seus dados — não cria uma segunda confirmação."
          : "Com carinho, esperamos você."}
      </footer>
    </main>
  );
}
