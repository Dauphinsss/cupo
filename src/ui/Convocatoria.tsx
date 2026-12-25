import type { Oficial } from "@/db/esquema";
import { diaLargo, diasHasta } from "@/dominio/formato";
import s from "./convocatoria.module.css";

/** Qué publicó la facultad, qué puso Cupo y de dónde sale. */
export function Convocatoria({ o }: { o: Oficial }) {
  return (
    <section className={s.ficha} aria-label="Datos de la convocatoria">
      <ul className={s.fechas}>
        {o.examenes.map((x) => {
          const d = diasHasta(x.dia);
          return <li key={x.dia} data-paso={d < 0}><strong>{diaLargo(x.dia)}{x.hora ? `, ${x.hora}` : ""}</strong><span>{x.nombre}{d < 0 ? ", ya pasó" : x.inscripcion ? `. ${x.inscripcion}.` : ""}</span></li>;
        })}
      </ul>
      <div className={s.detalle}>
        <p><strong>Materias.</strong> {o.materias}.</p>
        {o.confirmado.map((x) => <p key={x}>{x}</p>)}
        <p className={s.propuesto}><strong>Propuesto por Cupo.</strong> {o.propuesto.join(" ")}</p>
        <p className={s.fuente}>Fuente: <a href={o.fuente.url} target="_blank" rel="noreferrer">{o.fuente.nombre}</a>, revisada el {diaLargo(o.revisado)}. Puede cambiar: confirma siempre en la página de la facultad. Cupo no tiene relación con la universidad.</p>
      </div>
    </section>
  );
}
