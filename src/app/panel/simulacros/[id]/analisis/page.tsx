import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { LECTURAS, type Lectura, MINIMO_ENTREGAS } from "@/dominio/analisis";
import { numero, plural } from "@/dominio/formato";
import { analizarSimulacro, type PreguntaAnalizada } from "@/servidor/analisis";
import { Texto } from "@/ui/Texto";
import { abrirSimulacro } from "../datos";
import s from "../simulacro.module.css";
import { Mapa } from "./Mapa";

const TONO: Record<Lectura, string> = { revisar: "mal", "no-separa": "lapiz", "muy-dificil": "", "muy-facil": "", sirve: "bien", "pocos-datos": "" };
const conSigno = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const porciento = (n: number) => Math.round(n * 100);

export default async function PaginaAnalisis({ params, searchParams }: PageProps<"/panel/simulacros/[id]/analisis">) {
  const { sesion, sim } = await abrirSimulacro((await params).id);
  const { ver } = await searchParams;
  const { entregas, preguntas } = await conInstituto(sesion.institutoId, (db) => analizarSimulacro(db, sim.id));
  const base = `/panel/simulacros/${sim.id}/analisis`;
  const presentes = [...new Set(preguntas.map((p) => p.lectura))];
  const elegida = presentes.find((l) => l === ver);
  const visibles = elegida ? preguntas.filter((p) => p.lectura === elegida) : preguntas;

  if (entregas < MINIMO_ENTREGAS)
    return (
      <section className="bloque">
        <h2>Todavía no hay datos para opinar</h2>
        <p>El análisis compara a los alumnos entre sí. Hacen falta al menos {MINIMO_ENTREGAS} exámenes entregados y hay {entregas}. No cuentan los invitados ni quien repite una práctica.</p>
      </section>
    );

  return (
    <>
      <section className={`bloque ${s.resumen}`}>
        <div>
          <h2>{plural(entregas, "examen entregado", "exámenes entregados")}</h2>
          <dl>
            <div><dt>Acierto</dt><dd>De cada 100 alumnos, cuántos marcaron la correcta.</dd></div>
            <div><dt>Separación</dt><dd>Cuántos puntos más acierta el grupo de mejor nota que el de peor nota. Una buena pregunta pasa de 20.</dd></div>
            <div><dt>Grupos</dt><dd>El 27 % de los alumnos con mejor nota y el 27 % con peor nota, sin contar la propia pregunta.</dd></div>
          </dl>
        </div>
        <Mapa puntos={preguntas.map((p) => ({ id: p.id, codigo: p.codigo, x: porciento(p.dificultad), y: porciento(p.discriminacion), lectura: p.lectura, titulo: LECTURAS[p.lectura].titulo }))} />
      </section>
      <nav className="pestanas" aria-label="Filtrar preguntas">
        <Link href={base} aria-current={!elegida} scroll={false}>Todas ({preguntas.length})</Link>
        {presentes.map((l) => <Link key={l} href={`${base}?ver=${l}`} aria-current={l === elegida} scroll={false}>{LECTURAS[l].titulo} ({preguntas.filter((p) => p.lectura === l).length})</Link>)}
      </nav>
      <section className={s.preguntas} aria-label="Preguntas, primero las que conviene revisar">
        {visibles.map((p) => <Pregunta key={p.id} p={p} entregas={entregas} />)}
      </section>
    </>
  );
}

function Pregunta({ p, entregas }: { p: PreguntaAnalizada; entregas: number }) {
  return (
    <article className={s.pregunta} id={p.codigo}>
      <div className={s.preguntaCabeza}>
        <h3>{p.codigo}</h3>
        <span className={`etiqueta ${TONO[p.lectura]}`}>{LECTURAS[p.lectura].titulo}</span>
        <p>{p.materia}, {p.tema}</p>
      </div>
      <p className={s.enunciado}><Texto>{p.enunciado}</Texto></p>
      <div className={s.medidas}>
        <div>
          <Grupo nombre="Los de mejor nota" bien={p.mejores} de={p.tamanoGrupo} />
          <Grupo nombre="Los de peor nota" bien={p.bajos} de={p.tamanoGrupo} />
        </div>
        <dl className={s.cifras}>
          <div><dt>Acierto</dt><dd>{porciento(p.dificultad)} %</dd></div>
          <div><dt>Separación</dt><dd>{conSigno(porciento(p.discriminacion))}</dd></div>
        </dl>
      </div>
      <p className={s.consejo}><strong>{LECTURAS[p.lectura].consejo}</strong></p>
      <details>
        <summary>Qué marcaron</summary>
        <ul className={s.opciones}>
          {[...p.opciones.map((o, k) => ({ letra: "ABCDE"[k]!, texto: <Texto>{o.texto}</Texto>, n: o.n, correcta: k === p.correcta })), { letra: "", texto: <>En blanco</>, n: p.blancos, correcta: false }].map((o) => (
            <li key={o.letra} data-correcta={o.correcta}>
              <b>{o.letra}</b>
              <span>{o.texto}{o.correcta && " (correcta)"}</span>
              <span className="barra-nivel" aria-hidden="true"><i className={s.relleno} style={{ width: `${(o.n / entregas) * 100}%` }} /></span>
              <span className={s.cuantos}>{numero(o.n)} ({porciento(o.n / entregas)} %)</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}

/** Hasta 20 alumnos, un círculo por cada uno. Con más, diez círculos: cada uno es el 10 % del grupo. */
function Grupo({ nombre, bien, de }: { nombre: string; bien: number; de: number }) {
  const uno = de <= 20;
  const total = uno ? de : 10;
  const llenos = uno ? bien : Math.round((bien / de) * 10);
  return (
    <div className={s.grupo} style={{ "--columnas": total } as React.CSSProperties}>
      <p><span>{nombre}</span><span>{numero(bien)} de {numero(de)} acertaron</span></p>
      <div aria-hidden="true">
        {Array.from({ length: total }, (_, k) => <i key={k} data-llena={k < llenos} />)}
      </div>
    </div>
  );
}
