import { ICS_CONTEUDO } from "@/lib/event";

/**
 * Route handler (não Server Action) porque aqui o "cliente" é o próprio navegador
 * baixando um arquivo. Gerar a partir de `lib/event.ts` evita manter a data em dois
 * lugares — o que um arquivo estático em public/ obrigaria.
 */
export const dynamic = "force-static";

export function GET() {
  return new Response(ICS_CONTEUDO, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'attachment; filename="cha-de-casa-nova.ics"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
