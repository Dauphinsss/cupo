import type { Metadata } from "next";
import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { facultades, intentos, repasos, simulacroPreguntas, simulacros } from "@/db/esquema";
import { diaLargo, diasHasta, fechaCorta, fechaLarga, plural } from "@/dominio/formato";
import { notaDe } from "@/dominio/puntaje";
import { exigir } from "@/servidor/sesion";
import { Convocatoria } from "@/ui/Convocatoria";
import { Pestanas } from "@/ui/Pestanas";
import { Apodo } from "./Apodo";
import s from "./alumno.module.css";

export const metadata: Metadata = { title: "Mis simulacros" };

export default async function MisSimulacros({ searchParams }: PageProps<"/alumno">) {
  const ses = await exigir("alumno");
  const { facultad } = await searchParams;
  const ahora = new Date();
  const d = await conInstituto(ses.institutoId, async (db) => {
    const facs = await db.select().from(facultades);
    const cantidad = db.select({ id: simulacroPreguntas.simulacroId, n: count().as("n") }).from(simulacroPreguntas).groupBy(simulacroPreguntas.simulacroId).as("c");
    const sims = await db.select({ s: simulacros, n: cantidad.n }).from(simulacros).innerJoin(cantidad, eq(cantidad.id, simulacros.id)).orderBy(asc(simulacros.abre));
    const mios = await db.select({ i: intentos, s: simulacros, n: cantidad.n }).from(intentos).innerJoin(simulacros, eq(simulacros.id, intentos.simulacroId)).innerJoin(cantidad, eq(cantidad.id, simulacros.id)).where(eq(intentos.alumnoId, ses.usuarioId)).orderBy(desc(intentos.inicio));
    const [r] = await db.select({ n: count() }).from(repasos).where(and(eq(repasos.alumnoId, ses.usuarioId), lte(repasos.toca, sql`now()`)));
    return { facs, sims, mios, repaso: r!.n };
  });
  const facs = d.facs.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const abiertos = (f: string) => d.sims.filter(({ s: x }) => x.facultadId === f && x.abre <= ahora && (!x.cierra || x.cierra > ahora)).length;
  const elegida = facs.find((f) => f.id === facultad) ?? facs.find((f) => f.id === d.mios[0]?.s.facultadId) ?? [...facs].sort((a, b) => abiertos(b.id) - abiertos(a.id))[0];
  if (!elegida) return <p className="aviso">Tu instituto todavía no cargó ninguna facultad.</p>;

  const suyos = d.sims.filter(({ s: x }) => x.facultadId === elegida.id).map((x) => {
    const mis = d.mios.filter((m) => m.i.simulacroId === x.s.id);
    const abierto = mis.some((m) => !m.i.entregado && m.i.limite > ahora);
    const hecho = mis.some((m) => m.i.entregado);
    const estado = abierto ? "sigue" : x.s.modo === "programado" && hecho ? "hecho" : x.s.cierra && x.s.cierra <= ahora ? "cerrado" : x.s.abre > ahora ? "espera" : "abierto";
    return { ...x, estado };
  });
  const programados = suyos.filter((x) => x.s.modo === "programado" && x.estado !== "cerrado" && x.estado !== "hecho");
  // La práctica que ya empezó va primero; después, de la más corta a la más larga.
  const practicas = suyos.filter((x) => x.s.modo === "practica").sort((a, b) => Number(b.estado === "sigue") - Number(a.estado === "sigue") || a.n - b.n);
  const entregados = d.mios.filter((m) => m.i.entregado);
  const examen = elegida.oficial?.examenes.map((x) => ({ ...x, faltan: diasHasta(x.dia, ahora) })).find((x) => x.faltan >= 0);

  return (
    <>
      <Pestanas nombre="Facultad" elegida={elegida.id}>
        {facs.map((f) => <Link key={f.id} href={`/alumno?facultad=${f.id}`} aria-current={f.id === elegida.id} scroll={false}>{f.nombre}</Link>)}
      </Pestanas>

      <section className={s.cima} aria-label={`Simulacros de ${elegida.nombre}`}>
        <div className={s.cimaTexto}>
          {examen ? (
            <h1><span className={`cifra-grande ${s.dias}`}>{examen.faltan === 0 ? "Hoy" : examen.faltan}</span> <span>{examen.faltan === 0 ? "es" : examen.faltan === 1 ? "día para" : "días para"} el examen de {elegida.nombre}</span></h1>
          ) : (
            <h1>{elegida.nombre}</h1>
          )}
          {examen && <p className={s.cuando}>{diaLargo(examen.dia)}. {elegida.cupos ? `Entran ${elegida.cupos}, por orden de nota.` : `Se aprueba con ${elegida.notaMinima} sobre 100.`}</p>}
          <div className={s.practicas}>
            {practicas.map(({ s: x, n, estado }, i) => (
              <Link key={x.id} className={`boton ${estado === "sigue" ? "lapiz" : i ? "claro" : ""}`} href={`/rendir/${x.id}`} prefetch={false}>
                {estado === "sigue" ? "Continuar mi práctica" : i === 0 && practicas.length > 1 ? `Practicar ${n} preguntas` : `Completo, ${n} preguntas`}
                <small>{x.minutos} min</small>
              </Link>
            ))}
          </div>
        </div>
        <img src="/media/cronometro-cuaderno.webp" alt="" width={1400} height={933} />
      </section>

      {d.repaso > 0 && (
        <Link className={s.repaso} href="/repaso">
          <span className="cifra-grande">{d.repaso}</span>
          <span><strong>{d.repaso === 1 ? "pregunta te toca" : "preguntas te tocan"} repasar hoy</strong> Son las que fallaste antes. Vuelven hasta que las sepas.</span>
          <span className={s.flecha} aria-hidden="true" />
        </Link>
      )}

      {programados.length > 0 && (
        <section className={s.lista}>
          <h2>Simulacros del instituto</h2>
          {programados.map(({ s: x, n, estado }) => (
            <article key={x.id} className={s.simulacro}>
              <div>
                <h3>{x.titulo}</h3>
                <p>{n} preguntas en {x.minutos} minutos. Se rinde una sola vez.</p>
                <p className={s.plazo}>{estado === "espera" ? `Abre el ${fechaLarga(x.abre)}` : x.cierra ? `Abierto hasta el ${fechaLarga(x.cierra)}` : ""}</p>
              </div>
              <Link className={`boton ${estado === "espera" ? "claro" : estado === "sigue" ? "lapiz" : ""}`} href={`/rendir/${x.id}`} prefetch={false}>{estado === "sigue" ? "Continuar" : estado === "espera" ? "Sala de espera" : "Rendir"}</Link>
            </article>
          ))}
        </section>
      )}

      {elegida.oficial && (
        <details className={s.convocatoria}>
          <summary>Qué entra y cuándo es el examen de {elegida.nombre}</summary>
          <Convocatoria o={elegida.oficial} />
        </details>
      )}

      {entregados.length > 0 && (
        <section className="bloque">
          <h2>Tus notas</h2>
          <ul className={s.hechos}>
            {entregados.slice(0, 12).map((m) => {
              const nota = notaDe(m.i.puntaje ?? 0, m.n * m.s.puntosCorrecta);
              return (
                <li key={m.i.id}>
                  <Link href={`/resultado/${m.i.id}`}>
                    <strong>{m.s.titulo}</strong>
                    <span className="suave">{fechaCorta(m.i.inicio)}, {m.i.correctas} de {plural(m.n, "pregunta", "preguntas")}</span>
                    <span className={`barra-nivel ${nota < m.s.notaMinima ? "bajo" : ""}`}><i style={{ width: `${nota}%` }} /></span>
                    <span className={s.nota}>{nota}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <Apodo actual={ses.apodo} />
    </>
  );
}
