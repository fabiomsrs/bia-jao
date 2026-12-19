import { EVENTO, GOOGLE_CALENDAR_URL, ICS_URL, MAPS_URL } from "@/lib/event";

function IconeCalendario() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" className="size-5 shrink-0 stroke-terra-600">
      <rect x="3" y="5" width="18" height="16" rx="3" stroke="currentColor" />
      <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeLinecap="round" />
    </svg>
  );
}

function IconeLocal() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" className="size-5 shrink-0 stroke-terra-600">
      <path
        d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"
        stroke="currentColor"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="10" r="2.5" stroke="currentColor" />
    </svg>
  );
}

const botaoSecundario =
  "inline-flex items-center justify-center gap-2 rounded-full border border-areia-300 bg-white px-4 py-2.5 text-sm font-medium text-tinta-800 transition hover:border-terra-400 hover:bg-areia-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500/40";

export function EventInfo() {
  return (
    <header className="text-center">
      <p className="text-sm font-medium tracking-[0.22em] text-terra-600 uppercase">
        {EVENTO.casal}
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance text-tinta-900 sm:text-5xl">
        {EVENTO.titulo}
      </h1>
      <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-tinta-700">
        A casa nova está pronta — e ela só fica completa com você aqui.
      </p>

      <div className="mx-auto mt-8 max-w-md overflow-hidden rounded-2xl border border-areia-200 bg-white text-left shadow-sm">
        <div className="flex items-start gap-4 border-b border-areia-200 px-5 py-4">
          <IconeCalendario />
          <div>
            <p className="font-medium text-tinta-900">{EVENTO.dataTexto}</p>
            <p className="text-sm text-tinta-700">às {EVENTO.horaTexto}</p>
          </div>
        </div>

        <div className="flex items-start gap-4 px-5 py-4">
          <IconeLocal />
          <div>
            <p className="font-medium text-tinta-900">{EVENTO.endereco.rua}</p>
            <p className="text-sm text-tinta-700">{EVENTO.endereco.cidade}</p>
            <p className="text-sm text-tinta-700">CEP {EVENTO.endereco.cep}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-5 flex max-w-md flex-wrap items-center justify-center gap-2">
        <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className={botaoSecundario}>
          Ver no mapa
        </a>
        <a
          href={GOOGLE_CALENDAR_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={botaoSecundario}
        >
          Google Agenda
        </a>
        <a href={ICS_URL} download className={botaoSecundario}>
          Baixar .ics
        </a>
      </div>
    </header>
  );
}
