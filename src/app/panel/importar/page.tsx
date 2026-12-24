import type { Metadata } from "next";
import { exigir } from "@/servidor/sesion";
import { Importador } from "./Importador";

export const metadata: Metadata = { title: "Importar preguntas" };

export default async function Importar() {
  await exigir("docente");
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Importar preguntas</h1>
          <p>Sube un Excel o un CSV con una pregunta por fila. Primero ves qué filas están bien y cuáles no. Nada se guarda hasta que confirmes.</p>
        </div>
        <a className="boton claro" href="/api/plantilla" download>Descargar plantilla de Excel</a>
      </div>
      <Importador />
    </>
  );
}
