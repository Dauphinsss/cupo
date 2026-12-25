import type { Metadata } from "next";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { arbolDeTemas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { listarFacultades } from "@/servidor/simulacros";
import { Armado } from "./Armado";

export const metadata: Metadata = { title: "Armar un simulacro" };

/** Mañana a las 8 en Bolivia, en el formato que pide el campo de fecha. */
function sugerido() {
  const d = new Date(Date.now() - 4 * 3_600_000 + 86_400_000).toISOString().slice(0, 10);
  return { abre: `${d}T08:00`, cierra: `${d}T12:00` };
}

export default async function Nuevo() {
  const ses = await exigir("docente");
  const { facs, arbol } = await conInstituto(ses.institutoId, async (db) => ({ facs: await listarFacultades(db), arbol: await arbolDeTemas(db) }));
  return (
    <>
      <div className="entrada"><div><h1>Armar un simulacro</h1><p>Dices cuántas preguntas quieres de cada tema y Cupo las sortea del banco. Todos rinden las mismas, cada uno en distinto orden.</p></div></div>
      {facs.length === 0 ? (
        <p className="aviso ojo">Primero crea el formato de una facultad. <Link href="/panel/facultades/nueva">Crear formato</Link></p>
      ) : (
        <Armado arbol={arbol} fechas={sugerido()} facultades={facs.map((f) => ({ id: f.id, nombre: f.nombre, minutos: f.minutos, puntosCorrecta: f.puntosCorrecta, puntosIncorrecta: f.puntosIncorrecta, notaMinima: f.notaMinima, plan: f.plan }))} />
      )}
    </>
  );
}
