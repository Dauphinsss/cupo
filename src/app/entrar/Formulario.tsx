"use client";
import { useActionState } from "react";
import { entrar } from "../acciones";

export function Formulario({ institutos }: { institutos: { slug: string; nombre: string }[] }) {
  const [error, accion, espera] = useActionState(entrar, null);
  return (
    <form action={accion} className="formulario">
      <label className="campo"><span>Instituto</span>
        <select name="instituto" defaultValue="jacaranda">{institutos.map((i) => <option key={i.slug} value={i.slug}>{i.nombre}</option>)}</select>
      </label>
      <label className="campo"><span>Usuario</span><input name="usuario" autoComplete="username" autoCapitalize="none" required /></label>
      <label className="campo"><span>Clave</span><input name="clave" type="password" autoComplete="current-password" required /></label>
      {error && <p className="aviso mal" role="alert">{error}</p>}
      <button className="boton" disabled={espera}>{espera ? "Entrando" : "Entrar"}</button>
    </form>
  );
}
