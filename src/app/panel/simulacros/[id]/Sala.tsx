"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { EnSala, Estado } from "@/servidor/sala";
import { Lienzo } from "./Lienzo";
import s from "./simulacro.module.css";
import { useSala } from "./useSala";

const mil = (n: number) => n.toLocaleString("es-BO");
const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ESTADOS: Estado[] = ["esperando", "rindiendo", "sin-senal", "entregado"];
const hora = new Intl.DateTimeFormat("es-BO", { timeZone: "America/La_Paz", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
const POR_TANDA = 60;

export function Sala({ id, programado, abre, cierra }: { id: string; programado: boolean; abre: number; cierra: number | null }) {
  const sala = useSala(id);
  const [busca, setBusca] = useState("");
  const [solo, setSolo] = useState<Estado | null>(null);
  const [cuantos, setCuantos] = useState(POR_TANDA);
  const [senalado, setSenalado] = useState<string | null>(null);
  const [cerrado, setCerrado] = useState(false);
  const reloj = useRef<HTMLSpanElement>(null);

  // El reloj se escribe directo: no hace falta volver a armar la lista cada segundo.
  useEffect(() => {
    const pintar = () => {
      const t = Date.now() + sala.desfase.current;
      if (reloj.current) reloj.current.textContent = hora.format(t);
      setCerrado(cierra !== null && t >= cierra);
    };
    pintar();
    const i = setInterval(pintar, 500);
    return () => clearInterval(i);
  }, [cierra, sala.desfase]);

  const nombres: Record<Estado, string> = { esperando: cerrado ? "No rindieron" : "Esperando", rindiendo: "Rindiendo", "sin-senal": "Sin señal", entregado: "Entregaron" };
  const deUno: Record<Estado, string> = { esperando: cerrado ? "No rindió" : "Esperando", rindiendo: "Rindiendo", "sin-senal": "Sin señal", entregado: "Entregó" };
  const describir = (a: EnSala) => (a.estado === "esperando" ? deUno.esperando : `${deUno[a.estado]}, ${a.n} de ${sala.total} respondidas`);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` avisa que cambió el mapa.
  const lista = useMemo(() => [...sala.alumnos.current.values()], [sala.version]);
  const cuenta = useMemo(() => {
    const c = { esperando: 0, rindiendo: 0, "sin-senal": 0, entregado: 0 };
    for (const a of lista) c[a.estado]++;
    return c;
  }, [lista]);
  const filtro = useMemo(() => {
    const q = sinTildes(busca.trim());
    return q || solo ? (a: EnSala) => (!solo || a.estado === solo) && (!q || sinTildes(a.nombre).includes(q)) : null;
  }, [busca, solo]);
  const visibles = filtro ? lista.filter(filtro) : lista;

  return (
    <>
      <section className={s.sala} aria-labelledby="sala-titulo">
        <h2 id="sala-titulo" className="solo-lector">Sala en vivo</h2>
        <div className={s.salaDatos}>
          <div>
            <span className={s.salaHora} ref={reloj} suppressHydrationWarning>--:--:--</span>
            <p className={s.enlace} data-enlace={sala.enlace} role="status">
              <i />
              {sala.enlace === "en-vivo" && "En vivo, con la hora del servidor"}
              {sala.enlace === "conectando" && "Conectando con la sala"}
              {sala.enlace === "cortado" && "Se cortó la conexión. Lo que ves puede estar atrasado; se vuelve a conectar sola."}
              {sala.enlace === "sin-permiso" && "Tu sesión terminó. Vuelve a entrar para seguir mirando."}
            </p>
          </div>
          <div className={s.contadores} role="group" aria-label="Filtrar por estado">
            {ESTADOS.map((e) => (
              <button key={e} type="button" data-estado={e} aria-pressed={solo === e} onClick={() => { setSolo(solo === e ? null : e); setCuantos(POR_TANDA); }}>
                <span><i />{nombres[e]}</span>
                <strong data-prueba={`cuenta-${e}`}>{mil(cuenta[e])}</strong>
              </button>
            ))}
          </div>
        </div>
        {lista.length > 0 ? (
          <Lienzo sala={sala} filtro={filtro} senalado={senalado} alSenalar={setSenalado} describir={describir} />
        ) : sala.enlace === "en-vivo" ? (
          <p className={s.vacia}>{programado ? "El instituto todavía no tiene alumnos." : "Nadie empezó esta práctica todavía."}</p>
        ) : null}
        {programado && lista.length > 0 && cuenta.esperando === lista.length && !cerrado && <EsperaApertura abre={abre} desfase={sala.desfase} />}
      </section>

      <section className="bloque" aria-labelledby="lista-titulo">
        <div className={s.listaCabeza}>
          <h2 id="lista-titulo">Alumno por alumno</h2>
          <label className="campo"><span>Buscar por nombre</span><input type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setCuantos(POR_TANDA); }} /></label>
        </div>
        <p className="suave" role="status">{filtro ? `${mil(visibles.length)} de ${mil(lista.length)} alumnos` : `${mil(lista.length)} alumnos`}</p>
        <ul className={s.lista}>
          {visibles.slice(0, cuantos).map((a) => (
            <li key={a.id} data-estado={a.estado} data-alumno={a.id} onPointerEnter={() => setSenalado(a.id)} onPointerLeave={() => setSenalado(null)}>
              <i />
              <strong>{a.nombre}</strong>
              <span>{describir(a)}</span>
              <span className="barra-nivel" aria-hidden="true"><i style={{ width: `${sala.total ? (a.n / sala.total) * 100 : 0}%` }} /></span>
            </li>
          ))}
        </ul>
        {visibles.length > cuantos && <button type="button" className="boton claro" onClick={() => setCuantos((c) => c + POR_TANDA * 2)}>Mostrar más ({mil(visibles.length - cuantos)})</button>}
      </section>
    </>
  );
}

function EsperaApertura({ abre, desfase }: { abre: number; desfase: React.RefObject<number> }) {
  const [falta, setFalta] = useState(0);
  useEffect(() => {
    const f = () => setFalta(abre - Date.now() - desfase.current);
    f();
    const i = setInterval(f, 1000);
    return () => clearInterval(i);
  }, [abre, desfase]);
  if (falta <= 0) return null;
  const min = Math.floor(falta / 60_000);
  const texto = min >= 2880 ? `${Math.floor(min / 1440)} días` : min >= 120 ? `${Math.floor(min / 60)} horas` : min >= 1 ? `${min} min ${Math.floor((falta / 1000) % 60)} s` : `${Math.ceil(falta / 1000)} s`;
  return <p className={s.vacia}>Abre en {texto}. Cuando un alumno empiece, su círculo se pinta.</p>;
}
