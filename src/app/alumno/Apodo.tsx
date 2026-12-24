"use client";
import { useActionState } from "react";
import { cambiarApodo } from "../acciones";
import s from "./alumno.module.css";

export function Apodo({ actual }: { actual: string }) {
  const [mensaje, accion, espera] = useActionState(cambiarApodo, null);
  return (
    <form action={accion} className={s.apodo}>
      <label className="campo"><span>Tu apodo en el ranking</span><input key={actual} name="apodo" defaultValue={actual} maxLength={24} /></label>
      <button className="boton chico claro" disabled={espera}>Guardar</button>
      {mensaje && <p role="status">{mensaje}</p>}
    </form>
  );
}
