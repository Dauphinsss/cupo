"use client";
import { type ReactNode, useEffect, useState } from "react";
import s from "./resultado.module.css";

/** El contenido llega armado del servidor; aquí solo se decide qué se muestra. */
export function Preguntas({ falladas, total, children }: { falladas: number; total: number; children: ReactNode }) {
  const [solo, setSolo] = useState(falladas > 0);
  // Si toca un círculo de una pregunta oculta, se muestran todas antes de bajar hasta ella.
  useEffect(() => {
    const ver = () => {
      const e = document.getElementById(location.hash.slice(1));
      if (!e?.matches("[data-bien='true']")) return;
      setSolo(false);
      requestAnimationFrame(() => e.scrollIntoView());
    };
    ver();
    const toque = (ev: MouseEvent) => { if ((ev.target as Element).closest?.("a[href^='#p']")) setTimeout(ver, 0); };
    addEventListener("hashchange", ver);
    document.addEventListener("click", toque);
    return () => { removeEventListener("hashchange", ver); document.removeEventListener("click", toque); };
  }, []);
  return (
    <section className={s.preguntas} data-solo={solo} aria-label="Explicaciones">
      <div className={s.filtro}>
        <h2>Explicaciones</h2>
        <div className="pestanas">
          <button type="button" aria-pressed={solo} disabled={falladas === 0} onClick={() => setSolo(true)}>Solo las que fallé ({falladas})</button>
          <button type="button" aria-pressed={!solo} onClick={() => setSolo(false)}>Todas ({total})</button>
        </div>
      </div>
      {children}
    </section>
  );
}
