"use client";
import { useActionState, useState } from "react";
import { cambiarClave, crearAlumno, type Respuesta } from "./acciones";
import s from "./alumnos.module.css";

const LETRAS = "abcdefghjkmnpqrstuvwxyz23456789";
/** Sin letras que se confundan al copiarlas de un papel, como la l y el 1. */
const generar = () => Array.from(crypto.getRandomValues(new Uint32Array(10)), (n) => LETRAS[n % LETRAS.length]).join("");

function Clave() {
  const [v, setV] = useState("");
  return (
    <div className="campo">
      <label className="campo"><span>Clave</span><input name="clave" value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={8} required /></label>
      <button type="button" className="boton chico claro" onClick={() => setV(generar())}>Generar una</button>
    </div>
  );
}
const Aviso = ({ r }: { r: Respuesta }) => (r ? <p className={`aviso ${r.bien ? "" : "mal"}`} role={r.bien ? "status" : "alert"}>{r.mensaje}</p> : null);

export function NuevoAlumno() {
  const [r, accion, espera] = useActionState(crearAlumno, null);
  return (
    <details className="bloque" open={r ? true : undefined}>
      <summary className={s.abrir}>Agregar un alumno</summary>
      {/* La clave nueva vacía el formulario después de cada alta. */}
      <form action={accion} className="formulario" style={{ marginTop: 18 }} key={r?.bien ? r.mensaje : "alta"}>
        <div className={s.tres}>
          <label className="campo"><span>Nombre completo</span><input name="nombre" autoComplete="off" required /></label>
          <label className="campo"><span>Usuario</span><input name="usuario" autoComplete="off" autoCapitalize="none" spellCheck={false} required /></label>
          <Clave />
        </div>
        <Aviso r={r} />
        <button className="boton" disabled={espera}>{espera ? "Agregando" : "Agregar alumno"}</button>
      </form>
    </details>
  );
}

export function NuevaClave({ alumnoId }: { alumnoId: string }) {
  const [r, accion, espera] = useActionState(cambiarClave.bind(null, alumnoId), null);
  return (
    <details className="bloque">
      <summary className={s.abrir}>Cambiar su clave</summary>
      <form action={accion} className="formulario" style={{ marginTop: 18, maxWidth: 420 }}>
        <Clave />
        <Aviso r={r} />
        <button className="boton" disabled={espera}>{espera ? "Cambiando" : "Cambiar clave"}</button>
      </form>
    </details>
  );
}
