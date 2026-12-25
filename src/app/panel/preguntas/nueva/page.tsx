import type { Metadata } from "next";
import { conInstituto } from "@/db/cliente";
import { arbolDeTemas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { Editor } from "../Editor";

export const metadata: Metadata = { title: "Nueva pregunta" };

export default async function Nueva() {
  const ses = await exigir("docente");
  const arbol = await conInstituto(ses.institutoId, (db) => arbolDeTemas(db));
  return (
    <>
      <div className="entrada"><div><h1>Nueva pregunta</h1><p>Escribe el texto normal. Si lleva una fórmula, ponla entre dos signos $ y mira cómo queda antes de guardar.</p></div></div>
      <Editor arbol={arbol} id={null} usos={0} activa inicial={{ codigo: "", temaId: null, materiaNueva: "", temaNuevo: "", enunciado: "", imagenId: null, opciones: ["", "", "", ""], correcta: 0, explicacion: "" }} />
    </>
  );
}
