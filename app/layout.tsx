import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import { EVENTO } from "@/lib/event";
import "./globals.css";

const sans = Geist({ variable: "--font-corpo", subsets: ["latin"] });

/*
 * A página divulga o endereço da casa e os nomes do casal. Não pode ser indexada:
 * o link circula em grupo privado e não queremos isso no Google.
 */
export const metadata: Metadata = {
  title: `${EVENTO.titulo} — ${EVENTO.casal}`,
  description: `${EVENTO.dataCompleta}. Confirme sua presença e escolha um presente.`,
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false },
  },
  openGraph: {
    title: `${EVENTO.titulo} — ${EVENTO.casal}`,
    description: `${EVENTO.dataCompleta} — ${EVENTO.endereco.cidade}`,
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fdfaf7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${sans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
