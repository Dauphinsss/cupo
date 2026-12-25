import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { enMinutos, fechaCorta, numero, plural } from "@/dominio/formato";
import { resultadosDe } from "@/servidor/analisis";
import { abrirSimulacro } from "../datos";
import s from "../simulacro.module.css";

export default async function PaginaResultados({ params }: PageProps<"/panel/simulacros/[id]/resultados">) {
  const { sesion, sim } = await abrirSimulacro((await params).id);
  const filas = await conInstituto(sesion.institutoId, (db) => resultadosDe(db, sim.id));
  if (!filas.length)
    return <section className="bloque"><h2>Nadie entregó todavía</h2><p>Aquí aparecen las notas apenas cada alumno entrega. Los invitados no cuentan.</p></section>;

  const promedio = filas.reduce((n, f) => n + f.correctas, 0) / filas.length;
  const orden = [...filas].sort((a, b) => a.correctas - b.correctas);
  const medio = orden.length / 2;
  const mediana = (orden[Math.ceil(medio) - 1]!.correctas + orden[Math.floor(medio)]!.correctas) / 2;
  const maximo = sim.total * sim.puntosCorrecta;
  const tramos = Array.from({ length: 10 }, (_, i) => filas.filter((f) => Math.min(9, Math.floor((f.correctas / sim.total) * 10)) === i).length);
  const enPuntos = filas.length <= 120;
  const mayor = Math.max(...tramos);

  return (
    <>
      <section className={`bloque ${s.contenida}`}>
        <div className={s.dosCifras}>
          <div><strong>{numero(Math.round(promedio * 10) / 10)}</strong>correctas en promedio, de {sim.total}</div>
          <div><strong>{numero(mediana)}</strong>en la mitad de la lista</div>
          <div><strong>{filas.length}</strong>{filas.length === 1 ? "examen entregado" : "exámenes entregados"}</div>
        </div>
        <h2 style={{ marginTop: 34 }}>Cómo se reparten las notas</h2>
        <p className="suave">{enPuntos ? "Cada círculo es un alumno." : "Cada columna muestra cuántos alumnos hay."} Abajo, desde qué porcentaje de correctas empieza cada grupo.</p>
        <div className={s.columnas} role="img" aria-label={tramos.map((n, i) => `De ${i * 10} a ${i * 10 + 10} %: ${plural(n, "alumno", "alumnos")}`).join(". ")}>
          {tramos.map((n, i) => (
            <div key={i} className={s.columna} title={`De ${i * 10} a ${i * 10 + 10} %: ${plural(n, "alumno", "alumnos")}`}>
              <span>{n || ""}</span>
              {enPuntos ? <div className={s.pilaPuntos}>{Array.from({ length: n }, (_, k) => <i key={k} />)}</div> : <div className={s.torre} style={{ height: (n / mayor) * 180 }} />}
              <span className={s.eje}>{i * 10}</span>
            </div>
          ))}
        </div>
      </section>
      <section className={`bloque ${s.contenida}`}>
        <h2>Notas</h2>
        <p className="suave" style={{ marginBottom: 12 }}>{sim.modo === "practica" ? "Se muestra el primer intento de cada alumno." : "De mayor a menor puntaje."}</p>
        <div className="desliza" tabIndex={0} role="region" aria-label="Tabla de notas">
          <table className="tabla">
            <thead><tr><th className="n">Lugar</th><th>Alumno</th><th className="n">Puntaje</th><th className="n">Correctas</th><th className="n">Incorrectas</th><th className="n">En blanco</th><th className="n">Tiempo</th><th className="n">Fecha</th></tr></thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.id}>
                  <td className="n">{1 + filas.findIndex((x) => x.puntaje === f.puntaje)}</td>
                  <td><Link href={`/panel/alumnos/${f.alumnoId}`}>{f.nombre}</Link>{f.tarde && <> <span className="etiqueta lapiz" title="Algunas respuestas llegaron después del límite porque se le cortó internet">Envió tarde</span></>}</td>
                  <td className="n"><strong>{numero(f.puntaje)}</strong> de {numero(maximo)}</td>
                  <td className="n">{f.correctas}</td><td className="n">{f.incorrectas}</td><td className="n">{sim.total - f.correctas - f.incorrectas}</td>
                  <td className="n">{enMinutos(Math.round((f.entregado.getTime() - f.inicio.getTime()) / 60_000) * 60_000)}</td>
                  <td className="n">{fechaCorta(f.inicio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
