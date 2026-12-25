import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { conInstituto, esUuid } from "@/db/cliente";
import { arbolDeTemas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { listarFacultades } from "@/servidor/simulacros";
import { Convocatoria } from "@/ui/Convocatoria";
import { Formato } from "../Formato";

export const metadata: Metadata = { title: "Formato de examen" };

export default async function Editar({ params }: PageProps<"/panel/facultades/[id]">) {
  const ses = await exigir("docente");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const { f, arbol } = await conInstituto(ses.institutoId, async (db) => ({ f: (await listarFacultades(db)).find((x) => x.id === id), arbol: await arbolDeTemas(db) }));
  if (!f) notFound();
  return (
    <>
      <div className="entrada"><div><h1>{f.nombre}</h1><p>Este formato lo define tu instituto. Los simulacros ya creados no cambian.</p></div></div>
      {f.oficial && <Convocatoria o={f.oficial} />}
      <Formato id={f.id} arbol={arbol} inicial={{ nombre: f.nombre, minutos: f.minutos, puntosCorrecta: f.puntosCorrecta, puntosIncorrecta: f.puntosIncorrecta, notaMinima: f.notaMinima, plan: f.plan }} />
    </>
  );
}
