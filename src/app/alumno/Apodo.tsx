"use client";
import { useActionState } from "react";
import { cambiarApodo } from "../acciones";
import s from "./alumno.module.css";

export function Apodo({ actual }: { actual: string }) {
  const [mensaje, accion, espera] = useActionState(cambiarApodo, null);
  return (
    <form action={accion} className={s.apodo}>
      <p>En el ranking apareces como <strong>{actual}</strong>. Nadie ve tu nombre.</p>
      <label><span className="solo-lector">Tu apodo en el ranking</span><input key={actual} name="apodo" defaultValue={actual} maxLength={24} /></label>
      <button className="boton chico claro" disabled={espera}>{espera ? "Guardando" : "Cambiar apodo"}</button>
      {mensaje && <p role="status" className={s.mensaje}>{mensaje}</p>}
    </form>
  );
}
