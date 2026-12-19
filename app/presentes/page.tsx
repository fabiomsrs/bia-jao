import Link from "next/link";

import { GiftList } from "@/app/presentes/GiftList";
import { lerSessaoConvidado } from "@/lib/auth/session";
import { buscarConvidado } from "@/lib/dados";
import { EVENTO } from "@/lib/event";

// Lê cookie de sessão e o Admin SDK, então nunca pode ser pré-renderizada no build.
export const dynamic = "force-dynamic";

export default async function Presentes() {
  const sessao = await lerSessaoConvidado();
  const convidado = sessao ? await buscarConvidado(sessao.guestId) : null;

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-12 sm:py-16">
      <header className="text-center">
        <p className="text-sm font-medium tracking-[0.22em] text-terra-600 uppercase">
          {EVENTO.casal}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-tinta-900 sm:text-4xl">
          Lista de presentes
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-tinta-700">
          Ao reservar um presente, ele sai da lista para os outros convidados — assim ninguém
          compra a mesma coisa. Você pode reservar mais de um e liberar depois, se mudar de ideia.
        </p>
      </header>

      <div className="mt-10">
        <GiftList
          meuGuestId={sessao?.guestId ?? null}
          nomeConvidado={convidado?.nome ?? null}
        />
      </div>

      <footer className="mt-12 text-center">
        <Link
          href="/"
          className="text-sm font-medium text-terra-600 underline-offset-4 transition hover:underline"
        >
          Ver informações do evento
        </Link>
      </footer>
    </main>
  );
}
