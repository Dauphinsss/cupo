import type { Metadata } from "next";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { numero, plural } from "@/dominio/formato";
import { exigir } from "@/servidor/sesion";
import { listarFacultades } from "@/servidor/simulacros";
import s from "../panel.module.css";

export const metadata: Metadata = { title: "Formatos por facultad" };

export default async function Facultades() {
  const ses = await exigir("docente");
  const lista = await conInstituto(ses.institutoId, (db) => listarFacultades(db));
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Formatos por facultad</h1>
          <p>Cada formato dice cuánto dura el examen, cómo se puntúa y cuántas preguntas tiene de cada tema.</p>
        </div>
        <Link href="/panel/facultades/nueva" className="boton">Agregar una facultad</Link>
      </div>
      <p className="aviso ojo">Los formatos que vienen cargados son ejemplos, no los oficiales. Confírmalos con la convocatoria de cada facultad, que puede cambiar de una gestión a otra.</p>
      <ul className={s.lista}>
        {lista.map((f) => (
          <li key={f.id}>
            <Link href={`/panel/facultades/${f.id}`} className={s.simulacro} prefetch={false}>
              <span className={s.simulacroTexto}>
                <strong>{f.nombre}</strong>
                <span>{plural(f.plan.reduce((n, p) => n + p.cantidad, 0), "pregunta", "preguntas")} en {f.minutos} minutos</span>
                <span className="suave">Cada correcta vale {numero(f.puntosCorrecta)}. {f.puntosIncorrecta > 0 ? `Cada incorrecta resta ${numero(f.puntosIncorrecta)}.` : "Las incorrectas no restan."}</span>
              </span>
              <span className={s.accion}>Cambiar</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
