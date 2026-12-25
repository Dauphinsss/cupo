"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { textoSobre } from "@/dominio/formato";
import s from "../panel.module.css";
import { guardar } from "./acciones";
import { contraste, MINIMO } from "./contraste";

const SUGERIDOS = ["#5b3fc4", "#0b66b2", "#0b7a55", "#b8252f", "#8a3b12", "#1b2422", "#ffc531"];
const NOMBRES = ["Violeta", "Azul", "Verde", "Rojo", "Café", "Grafito", "Amarillo"];

export function Marca(inicial: { nombre: string; color: string }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(inicial.nombre);
  const [color, setColor] = useState(inicial.color);
  const [mensaje, setMensaje] = useState<{ mal: boolean; texto: string } | null>(null);
  const [espera, empezar] = useTransition();
  const valido = /^#[0-9a-f]{6}$/i.test(color);
  const legible = valido && contraste(color) >= MINIMO;
  const muestra = valido ? color : inicial.color;
  const enviar = () => empezar(async () => {
    try {
      const r = await guardar({ nombre, color });
      setMensaje(r.bien ? { mal: false, texto: "Cambios guardados." } : { mal: true, texto: r.error });
      if (r.bien) router.refresh();
    } catch {
      setMensaje({ mal: true, texto: "No se pudo guardar. Revisa tu internet e intenta otra vez." });
    }
  });
  return (
    <div className="dos">
      <form className="bloque formulario" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <label className="campo"><span>Nombre del instituto</span><input value={nombre} maxLength={60} required onChange={(e) => { setNombre(e.target.value); setMensaje(null); }} /></label>
        <fieldset className={s.colores}>
          <legend>Color</legend>
          <div>
            {SUGERIDOS.map((c, i) => <button key={c} type="button" style={{ background: c }} aria-label={NOMBRES[i]} aria-pressed={c === color.toLowerCase()} onClick={() => { setColor(c); setMensaje(null); }} />)}
          </div>
          <div className="fila-botones">
            <input type="color" value={muestra} aria-label="Elegir otro color" onChange={(e) => { setColor(e.target.value); setMensaje(null); }} />
            <label className="campo"><span className="solo-lector">Si tienes el código exacto de tu color</span><input value={color} maxLength={7} spellCheck={false} onChange={(e) => { setColor(e.target.value); setMensaje(null); }} /></label>
          </div>
        </fieldset>
        {!legible && <p className="aviso ojo">{valido ? "Con ese color no se lee bien el nombre. Elige uno más oscuro o más claro." : "Ese código no está completo. Es como este: #5b3fc4."}</p>}
        {mensaje && <p className={`aviso ${mensaje.mal ? "mal" : ""}`} role={mensaje.mal ? "alert" : "status"}>{mensaje.texto}</p>}
        <div className="fila-botones"><button className="boton" disabled={espera || !legible}>{espera ? "Guardando" : "Guardar cambios"}</button></div>
      </form>
      <aside className={s.muestra} style={{ background: muestra, color: textoSobre(muestra) }} aria-label="Vista previa">
        <strong>{nombre || "Tu instituto"}</strong>
        <div aria-hidden="true">{[..."ABCDE"].map((l, i) => <i key={l} data-llena={i === 1}>{l}</i>)}</div>
      </aside>
    </div>
  );
}
