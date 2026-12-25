import { formatos } from "../../contenido/umss";
import s from "./secciones.module.css";

const mes = new Intl.DateTimeFormat("es-BO", { month: "long", timeZone: "UTC" });

/** Las fechas y reglas que publicó cada facultad. La primera opción de Tecnología ya se rindió en diciembre. */
export function Facultades() {
  const filas = formatos
    .map((f) => ({ ...f, dia: f.oficial.examenes.find((x) => x.dia > f.oficial.revisado)! }))
    .filter((f) => f.nombre !== "Biología y Biotecnología")
    .sort((a, b) => a.dia.dia.localeCompare(b.dia.dia));
  return (
    <section className={s.facultades} aria-labelledby="titulo-facultades">
      <div>
        <h2 id="titulo-facultades">Con el formato de cada facultad</h2>
        <p>Materias, fechas y nota mínima de las convocatorias 2027 de Cochabamba, con su fuente a la vista. Si cambian, el instituto las ajusta.</p>
      </div>
      <ul>
        {filas.map((f) => (
          <li key={f.nombre}>
            <time dateTime={f.dia.dia}>{Number(f.dia.dia.slice(8))}<span>de {mes.format(new Date(f.dia.dia))}</span></time>
            <div><h3>{f.nombre}</h3><p>{f.resumen}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
