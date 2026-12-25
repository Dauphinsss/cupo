import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { esUuid } from "@/db/cliente";
import { enMinutos, fechaLarga, numero } from "@/dominio/formato";
import { notaDe } from "@/dominio/puntaje";
import { Burbuja } from "@/portada/Burbuja";
import { leerResultado } from "@/servidor/resultado";
import { exigir } from "@/servidor/sesion";
import { Leyenda } from "@/ui/Leyenda";
import { Texto } from "@/ui/Texto";
import { Cuenta } from "./Cuenta";
import { Preguntas } from "./Preguntas";
import s from "./resultado.module.css";

export const metadata: Metadata = { title: "Resultado" };

const TIPOS = { c: "correcta", x: "incorrecta", "-": "en blanco" } as const;

export default async function Resultado({ params }: PageProps<"/resultado/[id]">) {
  const ses = await exigir("alumno");
  const { id } = await params;
  const r = esUuid(id) ? await leerResultado(ses, id) : null;
  if (!r) notFound();
  if ("pendiente" in r) redirect(`/rendir/${r.pendiente}`);
  const { intento, simulacro, lista, nota, ranking, ocultaHasta } = r;
  const sobre100 = notaDe(nota.puntaje, nota.maximo);
  const paso = sobre100 >= simulacro.notaMinima;
  const mayor = Math.max(1, ...lista.map((p) => p.ms));
  const falladas = nota.total - nota.correctas;
  const temas = [...nota.porTema].map((t) => ({ ...t, pct: Math.round((t.correctas / t.total) * 100) })).sort((a, b) => a.pct - b.pct || b.total - a.total);
  const lentas = [...lista].sort((a, b) => b.ms - a.ms).slice(0, 3).filter((p) => p.ms > 0);
  const descuenta = simulacro.puntosIncorrecta > 0 || simulacro.puntosCorrecta !== 1;

  return (
    <>
      <div className={s.cima} data-paso={paso}>
        <div className={s.cimaTexto}>
        <div>
          <h1>{simulacro.titulo}</h1>
          <p className="suave">{r.facultad}, {fechaLarga(intento.inicio)}</p>
        </div>
        <p className={s.puntaje}><strong className="cifra-grande"><Cuenta hasta={sobre100} /></strong> sobre 100</p>
        <div className={s.medidor} style={{ "--nota": `${sobre100}%`, "--minima": `${simulacro.notaMinima}%` } as React.CSSProperties} aria-hidden="true"><i /><b>{simulacro.notaMinima}</b></div>
        <p className={s.veredicto}>{paso ? `Pasaste la nota mínima de ${simulacro.notaMinima}.` : `Te ${simulacro.notaMinima - sobre100 === 1 ? "faltó 1 punto" : `faltaron ${simulacro.notaMinima - sobre100} puntos`} para la nota mínima de ${simulacro.notaMinima}.`}{r.cupos ? ` En ${r.facultad} entran ${r.cupos}, por orden de nota.` : ""}</p>
        <ul className={s.datos}>
          <li><strong>{nota.correctas}</strong> de {nota.total} correctas</li>
          {descuenta && <li><strong>{numero(nota.puntaje)}</strong> de {numero(nota.maximo)} puntos</li>}
          <li><strong>{nota.incorrectas}</strong> {nota.incorrectas === 1 ? "incorrecta" : "incorrectas"}</li>
          <li><strong>{nota.blancos}</strong> en blanco</li>
          <li><strong>{enMinutos(intento.entregado!.getTime() - intento.inicio.getTime())}</strong> usados</li>
        </ul>
        {intento.tarde && <p className="aviso ojo">Algunas respuestas llegaron después de la hora por un corte de internet. Se contaron igual y tu instituto lo puede ver.</p>}
        </div>
        <img src={`/media/${paso ? "birretes-manos" : "mesa-desde-arriba"}.webp`} alt="" />
      </div>

      <div className="dos">
        <section className={`bloque ${s.boleta}`}>
          <div className={s.boletaCabeza}>
            {ocultaHasta ? <><h2>Por materia</h2><p className="aviso">Las respuestas y sus explicaciones se abren el {fechaLarga(ocultaHasta)}, cuando cierre para todos.</p></> : <><h2>Pregunta por pregunta</h2><p>Mientras más grande el círculo, más tiempo te tomó. Toca uno para verlo.</p><Leyenda /></>}
          </div>
          {nota.porMateria.map((m) => (
            <div key={m.nombre} className={s.materia}>
              <h3>{m.nombre}</h3><span>{m.correctas} de {m.total}</span>
              {ocultaHasta && <span className="barra-nivel" style={{ gridColumn: "1 / -1", marginTop: 6 }}><i style={{ width: `${(m.correctas / m.total) * 100}%` }} /></span>}
              <div className={s.puntos}>
                {lista.filter((p) => p.materia === m.nombre).map((p) => (
                  <a key={p.id} href={`#p${p.numero}`} data-tipo={p.tipo} style={{ animationDelay: `${Math.min(1300, 250 + p.numero * 16)}ms` }} aria-label={`Pregunta ${p.numero}, ${TIPOS[p.tipo]}, ${enMinutos(p.ms)}`}>
                    <b style={{ transform: `scale(${(0.5 + 0.5 * Math.sqrt(p.ms / mayor)).toFixed(2)})` }} />
                  </a>
                ))}
              </div>
            </div>
          ))}
          {lentas.length > 0 && <p className={s.lentas}>Donde más tardaste: {lentas.map((p, i) => <span key={p.id}>{i > 0 && (i === lentas.length - 1 ? " y " : ", ")}<a href={`#p${p.numero}`}>la {p.numero}</a> ({enMinutos(p.ms)})</span>)}.</p>}
        </section>

        <section className={`bloque ${s.ranking}`}>
          <h2>Ranking</h2>
          <p>Quedaste en el lugar <strong>{numero(ranking.mio.lugar)}</strong> de {numero(ranking.total)}.</p>
          <ol>
            {ranking.primeros.map((p) => <Fila key={p.lugar} {...p} />)}
            {ranking.mio.lugar > 10 && <Fila {...ranking.mio} />}
          </ol>
          <p className={s.pieRanking}>Solo se ven apodos. {simulacro.modo === "practica" ? "Cuenta el mejor intento de cada uno. " : ""}El tuyo se cambia en <Link href="/alumno">Simulacros</Link>.</p>
        </section>
      </div>

      <section className="bloque">
        <h2>Por tema</h2>
        <ul className={s.temas}>
          {temas.map((t) => (
            <li key={`${t.materia}/${t.nombre}`}>
              <span><strong>{t.nombre}</strong> <span className="suave">{t.materia}</span></span>
              <span className={`barra-nivel ${t.pct < 60 ? "bajo" : ""}`}><i style={{ width: `${Math.max(4, t.pct)}%` }} /></span>
              <span className={s.cuanto}>{t.correctas} de {t.total}</span>
            </li>
          ))}
        </ul>
      </section>

      {falladas > 0 && (
        <section className={s.repaso}>
          <div><h2>{falladas === 1 ? "La que fallaste vuelve" : `Las ${falladas} que fallaste vuelven`} {ocultaHasta ? "un día después del cierre" : "mañana"}</h2><p>Y otra vez a los 3 días, a la semana y a los 16 días, hasta que las sepas.</p></div>
          <Link className="boton" href="/repaso">Ir al repaso</Link>
        </section>
      )}

      {!ocultaHasta && <Preguntas falladas={falladas} total={lista.length}>
        {lista.map((p) => (
          <article key={p.id} id={`p${p.numero}`} className={`bloque ${s.pregunta}`} data-bien={p.tipo === "c"}>
            <header>
              <h3>Pregunta {p.numero} <span className="suave">{p.materia}, {p.tema}</span></h3>
              <span className={`etiqueta ${p.tipo === "c" ? "bien" : p.tipo === "x" ? "mal" : ""}`}>{p.tipo === "c" ? "Correcta" : p.tipo === "x" ? "Incorrecta" : "En blanco"}</span>
              <span className={s.tiempo}>{enMinutos(p.ms)}</span>
            </header>
            <p className="enunciado-app"><Texto>{p.enunciado}</Texto></p>
            {p.imagenId && (
              <img className="figura" src={`/api/imagenes/${p.imagenId}`} alt="Figura de la pregunta" loading="lazy" />
            )}
            <ul className={s.opciones}>
              {p.orden.map((o, k) => {
                const correcta = o === p.correcta, suya = o === p.opcion;
                return (
                  <li key={o} data-correcta={correcta} data-suya={suya}>
                    <Burbuja letra={"ABCDE"[k]} llena={correcta || suya} tono={correcta ? "bien" : suya ? "mal" : "grafito"} className={s.burbuja} />
                    <Texto>{p.opciones[o]!.texto}</Texto>
                    {(correcta || suya) && <em>{correcta ? (suya ? "Tu respuesta, correcta" : "Correcta") : "Tu respuesta"}</em>}
                  </li>
                );
              })}
            </ul>
            <p className={s.explicacion}><Texto>{p.explicacion}</Texto></p>
          </article>
        ))}
      </Preguntas>}
      <p><Link className="boton claro" href="/alumno">Volver a mis simulacros</Link></p>
    </>
  );
}

const Fila = ({ lugar, apodo, puntaje, yo }: { lugar: number; apodo: string; puntaje: number; yo: boolean }) => (
  <li value={lugar} data-yo={yo}><span className={s.lugar}>{lugar}</span><span>{apodo}{yo && <em> (tú)</em>}</span><strong>{numero(puntaje)}</strong></li>
);
