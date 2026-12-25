import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { conInstituto, esUuid } from "@/db/cliente";
import { fechaCorta, numero, plural } from "@/dominio/formato";
import { fichaDe } from "@/servidor/alumnos";
import { exigir } from "@/servidor/sesion";
import { Leyenda } from "@/ui/Leyenda";
import { NuevaClave } from "../Formularios";
import s from "../alumnos.module.css";
import { Evolucion } from "./Evolucion";

const abrir = cache(async (id: string) => {
  const ses = await exigir("docente");
  const f = esUuid(id) ? await conInstituto(ses.institutoId, (db) => fichaDe(db, id)) : null;
  return f ?? notFound();
});
export const generateMetadata = async ({ params }: PageProps<"/panel/alumnos/[id]">): Promise<Metadata> => ({ title: (await abrir((await params).id)).alumno.nombre });

/** Un círculo por pregunta mientras quepan; con muchas, cada uno resume varias y se avisa. */
const MAXIMO = 60;

export default async function PaginaAlumno({ params }: PageProps<"/panel/alumnos/[id]">) {
  const f = await abrir((await params).id);
  const total = f.materias.reduce((n, m) => n + m.total, 0);
  const correctas = f.materias.reduce((n, m) => n + m.correctas, 0);
  const cada = Math.max(1, Math.ceil(Math.max(0, ...f.materias.map((m) => m.total)) / MAXIMO));
  return (
    <>
      <div className="entrada">
        <div>
          <Link href="/panel/alumnos" className={s.volver}>Todos los alumnos</Link>
          <h1>{f.alumno.nombre}</h1>
          <p>Entra con el usuario «{f.alumno.usuario}». En el ranking aparece como {f.alumno.apodo}.</p>
        </div>
        {f.intentos.length > 0 && <a className="boton" href={`/api/alumnos/${f.alumno.id}/informe`} download>Descargar informe en PDF</a>}
      </div>
      {f.intentos.length === 0 ? (
        <p className="aviso">Todavía no entregó ningún simulacro.</p>
      ) : (
        <>
          <div className={s.pares}>
            <section className="bloque">
              <h2>Cómo va</h2>
              <p className="suave">Porcentaje de correctas en cada simulacro.</p>
              <Evolucion hitos={f.intentos.map((i) => ({ id: i.id, titulo: i.titulo, fecha: fechaCorta(i.inicio).replace(/ \d{4}$/, ""), porcentaje: Math.round((i.correctas / i.total) * 100), detalle: `${i.correctas} de ${i.total}, el ${fechaCorta(i.inicio)}` }))} />
            </section>
            <section className="bloque">
              <h2>Temas para reforzar</h2>
              {f.flojos.length === 0 ? <p>Ningún tema baja del 70 %.</p> : (
                <ul className={s.flojos}>
                  {f.flojos.map((t) => (
                    <li key={`${t.materia}/${t.nombre}`}>
                      <div><strong>{t.nombre}</strong><span className="suave">{t.materia}</span></div>
                      <span className={s.nota}>{t.correctas} de {t.total}</span>
                      <span className={`barra-nivel ${t.porcentaje < 50 ? "bajo" : ""}`} aria-hidden="true"><i style={{ width: `${t.porcentaje}%` }} /></span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          <section className="bloque">
            <div className={s.cabezaLista}>
              <div><h2>{numero(correctas)} de {numero(total)} correctas</h2><p className="suave">Suma de {plural(f.intentos.length, "simulacro", "simulacros")}. {cada === 1 ? "Cada círculo es una pregunta." : `Cada círculo resume ${cada} preguntas.`}</p></div>
              <Leyenda />
            </div>
            <div className={s.materias}>
              {f.materias.map((m) => (
                <div key={m.nombre}>
                  <h3>{m.nombre}</h3><span className={s.nota}>{m.correctas} de {m.total}</span>
                  <div className={`puntos ${s.circulos}`} aria-hidden="true">
                    {(["c", "x", "-"] as const).flatMap((t) => Array.from({ length: Math.round({ c: m.correctas, x: m.incorrectas, "-": m.blancos }[t] / cada) }, (_, k) => <i key={`${t}${k}`} data-tipo={t}><b /></i>))}
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className={`bloque ${s.contenida}`}>
            <h2>Sus simulacros</h2>
            <div className="desliza" tabIndex={0} role="region" aria-label="Simulacros entregados">
              <table className="tabla">
                <thead><tr><th>Simulacro</th><th className="n">Fecha</th><th className="n">Correctas</th><th className="n">Puntaje</th></tr></thead>
                <tbody>{[...f.intentos].reverse().map((i) => <tr key={i.id}><td><Link href={`/panel/simulacros/${i.simulacroId}/resultados`}>{i.titulo}</Link></td><td className="n">{fechaCorta(i.inicio)}</td><td className="n">{i.correctas} de {i.total}</td><td className="n">{numero(i.puntaje)}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
        </>
      )}
      <NuevaClave alumnoId={f.alumno.id} />
    </>
  );
}
