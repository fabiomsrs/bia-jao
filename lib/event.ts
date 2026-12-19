/**
 * Dados do evento. Tudo que muda de um chá para outro vive aqui.
 *
 * A data é escrita como texto literal de propósito: `new Date("2027-01-08T19:30:00")`
 * sem offset é interpretado de formas diferentes conforme o ambiente, e um convidado
 * fora do Brasil veria outro horário. Como a data é fixa, exibimos texto e usamos UTC
 * só nos links de calendário.
 */

export const EVENTO = {
  titulo: "Chá de Casa Nova",
  casal: "Bia & Jão",

  dataTexto: "8 de janeiro de 2027",
  horaTexto: "19h30",
  dataCompleta: "8 de janeiro de 2027, às 19h30",

  endereco: {
    rua: "Rua Cecília Nunes, nº 27",
    cidade: "Teresina - PI",
    cep: "64028-775",
  },
} as const;

export const ENDERECO_LINHA = `${EVENTO.endereco.rua} — ${EVENTO.endereco.cidade}`;
export const ENDERECO_COMPLETO = `${EVENTO.endereco.rua}, ${EVENTO.endereco.cidade}, CEP ${EVENTO.endereco.cep}`;

// Teresina é UTC-3 e não tem horário de verão, então 19h30 local = 22h30 UTC.
const INICIO_UTC = "20270108T223000Z";
const FIM_UTC = "20270109T023000Z"; // 23h30 local

export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${EVENTO.endereco.rua}, ${EVENTO.endereco.cidade}, ${EVENTO.endereco.cep}`,
)}`;

export const GOOGLE_CALENDAR_URL = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
  `${EVENTO.titulo} — ${EVENTO.casal}`,
)}&dates=${INICIO_UTC}/${FIM_UTC}&location=${encodeURIComponent(ENDERECO_COMPLETO)}`;

/** Servido por app/cha-de-casa-nova.ics/route.ts, estático desde o build. */
export const ICS_URL = "/cha-de-casa-nova.ics";

// DTSTAMP é "quando este arquivo foi gerado", não quando a festa começa.
const GERADO_UTC = "20261219T000000Z";

export const ICS_CONTEUDO = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "PRODID:-//bia-jao//cha-de-casa-nova//PT-BR",
  "CALSCALE:GREGORIAN",
  "BEGIN:VEVENT",
  "UID:cha-de-casa-nova-bia-jao-2027@bia-jao",
  `DTSTAMP:${GERADO_UTC}`,
  `DTSTART:${INICIO_UTC}`,
  `DTEND:${FIM_UTC}`,
  `SUMMARY:${EVENTO.titulo} — ${EVENTO.casal}`,
  `LOCATION:${ENDERECO_COMPLETO}`,
  "DESCRIPTION:Confirme sua presença e escolha um presente.",
  "END:VEVENT",
  "END:VCALENDAR",
  "",
].join("\r\n");
