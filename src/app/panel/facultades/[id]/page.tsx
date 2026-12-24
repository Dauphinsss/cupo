import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { conInstituto, esUuid } from "@/db/cliente";
import { arbolDeTemas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { listarFacultades } from "@/servidor/simulacros";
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
      <div className="entrada"><div><h1>{f.nombre}</h1><p>Confirma la duración, los puntos y los temas con la convocatoria de la facultad. Este formato lo define tu instituto y no es oficial.</p></div></div>
      <Formato id={f.id} arbol={arbol} inicial={{ nombre: f.nombre, minutos: f.minutos, puntosCorrecta: f.puntosCorrecta, puntosIncorrecta: f.puntosIncorrecta, plan: f.plan }} />
    </>
  );
}
