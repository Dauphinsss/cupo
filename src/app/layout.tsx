import type { Metadata, Viewport } from "next";
import { Special_Gothic, Special_Gothic_Expanded_One } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const texto = Special_Gothic({ subsets: ["latin"], axes: ["wdth"], variable: "--f-texto" });
const titular = Special_Gothic_Expanded_One({ subsets: ["latin"], weight: "400", variable: "--f-titular" });

export const metadata: Metadata = {
  title: "Cupo, simulacros de examen de ingreso",
  description:
    "Simulacros de examen de ingreso para preuniversitarios de Cochabamba, con reloj, mapa de preguntas y puntaje al entregar.",
};

export const viewport: Viewport = { themeColor: "#dcf2e1" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-BO" className={`${texto.variable} ${titular.variable}`}>
      <body>{children}</body>
    </html>
  );
}
