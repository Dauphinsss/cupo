import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { conInstituto, esUuid } from "@/db/cliente";
import { plural } from "@/dominio/formato";
import { arbolDeTemas, verPregunta } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { Editor } from "../Editor";

export const metadata: Metadata = { title: "Editar pregunta" };

export default async function Editar({ params }: PageProps<"/panel/preguntas/[id]">) {
  const ses = await exigir("docente");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const { arbol, p } = await conInstituto(ses.institutoId, async (db) => ({ arbol: await arbolDeTemas(db), p: await verPregunta(db, id) }));
  if (!p) notFound();
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Pregunta {p.codigo}</h1>
          <p>
            {p.usos ? `Está en ${plural(p.usos, "simulacro", "simulacros")}. Lo que cambies se verá en los que sigan abiertos.` : "Todavía no está en ningún simulacro."}
            {p.respuestas > 0 && " Los exámenes ya entregados conservan su nota."}
          </p>
        </div>
      </div>
      <Editor
        key={p.id} arbol={arbol} id={p.id} usos={p.usos + p.respuestas} activa={p.activa}
        inicial={{ codigo: p.codigo, temaId: p.temaId, materiaNueva: "", temaNuevo: "", enunciado: p.enunciado, imagenId: p.imagenId, opciones: p.opciones.map((o) => o.texto), correcta: p.correcta, explicacion: p.explicacion }}
      />
    </>
  );
}
