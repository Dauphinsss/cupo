"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import s from "./alumnos.module.css";

export type Fila = { id: string; nombre: string; usuario: string; apodo: string; rendidos: number; porcentaje: number | null; ultimo: string };
const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const TANDA = 100;

export function Lista({ filas }: { filas: Fila[] }) {
  const [busca, setBusca] = useState("");
  const [cuantos, setCuantos] = useState(TANDA);
  const visibles = useMemo(() => { const q = sinTildes(busca.trim()); return q ? filas.filter((f) => sinTildes(`${f.nombre} ${f.usuario} ${f.apodo}`).includes(q)) : filas; }, [busca, filas]);
  return (
    <section className="bloque" aria-labelledby="titulo-lista">
      <div className={s.cabezaLista}>
        <h2 id="titulo-lista">Todos los alumnos</h2>
        <label className="campo"><span>Buscar por nombre, usuario o apodo</span><input type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setCuantos(TANDA); }} /></label>
      </div>
      <p className="suave" role="status">{visibles.length === filas.length ? `${filas.length} alumnos` : `${visibles.length} de ${filas.length} alumnos`}</p>
      <ul className={s.lista}>
        {visibles.slice(0, cuantos).map((f) => (
          <li key={f.id}>
            <Link href={`/panel/alumnos/${f.id}`}>
              <strong>{f.nombre}</strong>
              <span className="suave">{f.rendidos === 0 ? "Aún no rindió" : `${f.rendidos} ${f.rendidos === 1 ? "simulacro" : "simulacros"}, el último el ${f.ultimo}`}</span>
              <span className={`barra-nivel ${f.porcentaje !== null && f.porcentaje < 50 ? "bajo" : ""}`} aria-hidden="true"><i style={{ width: `${f.porcentaje ?? 0}%` }} /></span>
              <span className={s.nota}>{f.porcentaje === null ? "Sin nota" : `${f.porcentaje} %`}</span>
            </Link>
          </li>
        ))}
      </ul>
      {visibles.length > cuantos && <button type="button" className="boton claro" onClick={() => setCuantos((c) => c + TANDA)}>Mostrar más ({visibles.length - cuantos})</button>}
    </section>
  );
}
