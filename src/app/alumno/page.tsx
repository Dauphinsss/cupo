import type { Metadata } from "next";
import { and, asc, count, desc, eq, lte, sql } from "drizzle-orm";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { facultades, intentos, repasos, simulacroPreguntas, simulacros } from "@/db/esquema";
import { fechaCorta, fechaLarga, numero, plural } from "@/dominio/formato";
import { exigir } from "@/servidor/sesion";
import { Apodo } from "./Apodo";
import s from "./alumno.module.css";

export const metadata: Metadata = { title: "Mis simulacros" };

export default async function MisSimulacros({ searchParams }: PageProps<"/alumno">) {
  const ses = await exigir("alumno");
  const { facultad } = await searchParams;
  const ahora = new Date();
  const d = await conInstituto(ses.institutoId, async (db) => {
    const facs = await db.select({ id: facultades.id, nombre: facultades.nombre }).from(facultades).orderBy(asc(facultades.nombre));
    const cantidad = db.select({ id: simulacroPreguntas.simulacroId, n: count().as("n") }).from(simulacroPreguntas).groupBy(simulacroPreguntas.simulacroId).as("c");
    const sims = await db.select({ s: simulacros, n: cantidad.n }).from(simulacros).innerJoin(cantidad, eq(cantidad.id, simulacros.id)).orderBy(desc(simulacros.modo), asc(simulacros.abre));
    const mios = await db.select({ i: intentos, titulo: simulacros.titulo, facultadId: simulacros.facultadId, puntos: simulacros.puntosCorrecta, n: cantidad.n }).from(intentos).innerJoin(simulacros, eq(simulacros.id, intentos.simulacroId)).innerJoin(cantidad, eq(cantidad.id, simulacros.id)).where(eq(intentos.alumnoId, ses.usuarioId)).orderBy(desc(intentos.inicio));
    const [r] = await db.select({ n: count() }).from(repasos).where(and(eq(repasos.alumnoId, ses.usuarioId), lte(repasos.toca, sql`now()`)));
    return { facs, sims, mios, repaso: r!.n };
  });
  const abiertos = (f: string) => d.sims.filter(({ s: x }) => x.facultadId === f && x.abre <= ahora && (!x.cierra || x.cierra > ahora)).length;
  const elegida = d.facs.find((f) => f.id === facultad) ?? d.facs.find((f) => f.id === d.mios[0]?.facultadId) ?? [...d.facs].sort((a, b) => abiertos(b.id) - abiertos(a.id))[0]!;
  const visibles = d.sims.filter(({ s: x }) => x.facultadId === elegida.id).map((x) => {
    const suyos = d.mios.filter((m) => m.i.simulacroId === x.s.id);
    const abierto = suyos.find((m) => !m.i.entregado && m.i.limite > ahora);
    const hecho = suyos.find((m) => m.i.entregado);
    const estado = abierto ? "sigue" : x.s.modo === "programado" && hecho ? "hecho" : x.s.cierra && x.s.cierra <= ahora ? "cerrado" : x.s.abre > ahora ? "espera" : "abierto";
    return { ...x, estado, hecho };
  }).filter((x) => x.estado !== "cerrado" && x.estado !== "hecho");
  const entregados = d.mios.filter((m) => m.i.entregado);

  return (
    <>
      <div className={s.cima}>
        <div>
          <h1>¿Qué vas a rendir?</h1>
          <p>Elige tu facultad. Los formatos son ejemplos que define el instituto: revisa siempre la convocatoria oficial.</p>
          <Apodo actual={ses.apodo} />
        </div>
        <img src="/media/cronometro-cuaderno.webp" alt="" width={1400} height={933} />
      </div>
      <nav className="pestanas" aria-label="Facultad">
        {d.facs.map((f) => <Link key={f.id} href={`/alumno?facultad=${f.id}`} aria-current={f.id === elegida.id} scroll={false}>{f.nombre}</Link>)}
      </nav>
      <section className={s.lista} aria-label={`Simulacros de ${elegida.nombre}`}>
        {visibles.length === 0 && <p className="aviso">No hay simulacros abiertos para esta facultad.</p>}
        {visibles.map(({ s: x, n, estado }) => (
          <article key={x.id} className={s.simulacro} data-modo={x.modo}>
            <div>
              <h2>{x.titulo}</h2>
              <p>{n} preguntas en {x.minutos} minutos. {x.puntosIncorrecta > 0 ? `Cada incorrecta resta ${numero(x.puntosIncorrecta)}.` : "Las incorrectas no restan."}</p>
              {x.modo === "programado" && <p className={s.cuando}>{estado === "espera" ? `Abre el ${fechaLarga(x.abre)}` : x.cierra ? `Abierto hasta el ${fechaLarga(x.cierra)}` : ""}</p>}
            </div>
            <Link className={`boton ${estado === "espera" ? "claro" : estado === "sigue" ? "lapiz" : ""}`} href={`/rendir/${x.id}`} prefetch={false}>{estado === "sigue" ? "Continuar" : estado === "espera" ? "Sala de espera" : "Rendir"}</Link>
          </article>
        ))}
      </section>
      {d.repaso > 0 && (
        <section className={s.repaso}>
          <div><h2>Te {d.repaso === 1 ? "toca" : "tocan"} {plural(d.repaso, "pregunta", "preguntas")} de repaso</h2><p>Son las que fallaste antes. Vuelven hasta que las sepas.</p></div>
          <Link className="boton" href="/repaso">Repasar</Link>
        </section>
      )}
      {entregados.length > 0 && (
        <section className="bloque">
          <h2>Ya rendidos</h2>
          <ul className={s.hechos}>
            {entregados.map((m) => (
              <li key={m.i.id}>
                <Link href={`/resultado/${m.i.id}`}>
                  <strong>{m.titulo}</strong>
                  <span className="suave">{fechaCorta(m.i.inicio)}</span>
                  <span className="barra-nivel"><i style={{ width: `${((m.i.correctas ?? 0) / m.n) * 100}%` }} /></span>
                  <span className={s.nota}>{m.i.correctas} de {m.n}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
