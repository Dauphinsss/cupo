import type { Metadata } from "next";
import { conInstituto } from "@/db/cliente";
import { arbolDeTemas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { Formato } from "../Formato";

export const metadata: Metadata = { title: "Nueva facultad" };

export default async function Nueva() {
  const ses = await exigir("docente");
  const arbol = await conInstituto(ses.institutoId, (db) => arbolDeTemas(db));
  return (
    <>
      <div className="entrada"><div><h1>Nueva facultad</h1><p>Copia la duración, los puntos y los temas de la convocatoria vigente.</p></div></div>
      <Formato id={null} arbol={arbol} inicial={{ nombre: "", minutos: 120, puntosCorrecta: 1, puntosIncorrecta: 0, notaMinima: 51, plan: [] }} />
    </>
  );
}
