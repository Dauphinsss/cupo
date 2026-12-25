"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { MateriaConteo } from "@/servidor/banco";
import { aCantidades, aPlan, CamposRegla, Plan, type Regla } from "../../facultades/Plan";
import s from "../../panel.module.css";
import { crear } from "./acciones";

type Facultad = Regla & { id: string; nombre: string; plan: { temaId: string; cantidad: number }[] };
const reglaDe = ({ minutos, puntosCorrecta, puntosIncorrecta, notaMinima }: Facultad): Regla => ({ minutos, puntosCorrecta, puntosIncorrecta, notaMinima });

export function Armado({ facultades, arbol, fechas }: { facultades: Facultad[]; arbol: MateriaConteo[]; fechas: { abre: string; cierra: string } }) {
  const router = useRouter();
  const [facultadId, setFacultad] = useState(facultades[0]!.id);
  const [titulo, setTitulo] = useState("");
  const [modo, setModo] = useState<"programado" | "practica">("programado");
  const [cuando, setCuando] = useState(fechas);
  const [mezclar, setMezclar] = useState(true);
  const [claveAlCerrar, setClaveAlCerrar] = useState(true);
  const [regla, setRegla] = useState(reglaDe(facultades[0]!));
  const [cantidades, setCantidades] = useState(aCantidades(facultades[0]!.plan));
  const [error, setError] = useState<string | null>(null);
  const [espera, empezar] = useTransition();

  const elegir = (id: string) => {
    const f = facultades.find((x) => x.id === id)!;
    setFacultad(id);
    setRegla(reglaDe(f));
    setCantidades(aCantidades(f.plan));
    setError(null);
  };
  const enviar = () => empezar(async () => {
    setError(null);
    try {
      const r = await crear({ facultadId, titulo, modo, ...cuando, mezclar, claveAlCerrar, ...regla, plan: aPlan(cantidades) });
      if (r.bien) router.push(`/panel/simulacros/${r.id}`);
      else setError(r.error);
    } catch {
      setError("No se pudo crear. Revisa tu internet e intenta otra vez.");
    }
  });

  return (
    <form className="formulario" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <div className="bloque formulario">
        <div className={s.par}>
          <label className="campo"><span>Título</span><input value={titulo} maxLength={100} required placeholder="Tercer simulacro de Medicina" onChange={(e) => setTitulo(e.target.value)} /></label>
          <label className="campo"><span>Facultad</span><select value={facultadId} onChange={(e) => elegir(e.target.value)}>{facultades.map((f) => <option key={f.id} value={f.id}>{f.nombre}</option>)}</select></label>
        </div>
        <fieldset className={s.modos}>
          <legend>¿Cómo se rinde?</legend>
          <label><input type="radio" name="modo" checked={modo === "programado"} onChange={() => setModo("programado")} /><span><strong>Programado</strong>Una sola vez, entre la fecha de apertura y la de cierre.</span></label>
          <label><input type="radio" name="modo" checked={modo === "practica"} onChange={() => setModo("practica")} /><span><strong>Práctica</strong>Siempre abierto, las veces que el alumno quiera.</span></label>
        </fieldset>
        {modo === "programado" && (
          <div className={s.par}>
            <label className="campo"><span>Abre</span><input type="datetime-local" required value={cuando.abre} onChange={(e) => setCuando((c) => ({ ...c, abre: e.target.value }))} /><small>Hora de Bolivia</small></label>
            <label className="campo"><span>Cierra</span><input type="datetime-local" required value={cuando.cierra} min={cuando.abre} onChange={(e) => setCuando((c) => ({ ...c, cierra: e.target.value }))} /><small>A esta hora se corta el examen, aunque a alguien le quede tiempo.</small></label>
          </div>
        )}
        <CamposRegla valor={regla} alCambiar={(r) => setRegla((x) => ({ ...x, ...r }))} />
        <label className={s.casilla}><input type="checkbox" checked={mezclar} onChange={(e) => setMezclar(e.target.checked)} />Mezclar el orden de preguntas y opciones para cada alumno</label>
        {modo === "programado" && <label className={s.casilla}><input type="checkbox" checked={claveAlCerrar} onChange={(e) => setClaveAlCerrar(e.target.checked)} />Mostrar las respuestas correctas recién cuando cierre, para que nadie las pase</label>}
      </div>
      <div className="bloque">
        <Plan arbol={arbol} valor={cantidades} alCambiar={(c) => { setCantidades(c); setError(null); }} />
        <p className={`suave ${s.pie}`}>Empieza con el formato de la facultad. Compáralo con la convocatoria vigente.</p>
      </div>
      {error && <p className="aviso mal" role="alert">{error}</p>}
      <div className="fila-botones"><button className="boton" disabled={espera}>{espera ? "Sorteando preguntas" : "Crear simulacro"}</button></div>
    </form>
  );
}
