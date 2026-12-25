"use client";
import { useEffect, useRef } from "react";

/** Cuenta desde cero hasta la nota. El número final ya viene del servidor, así que sin animación también se ve. */
export function Cuenta({ hasta }: { hasta: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const e = ref.current;
    if (!e || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const inicio = performance.now();
    let cuadro = requestAnimationFrame(function paso(t) {
      const k = Math.min(1, Math.max(0, t - inicio) / 1000);
      e.textContent = String(Math.round(hasta * (1 - (1 - k) ** 3)));
      if (k < 1) cuadro = requestAnimationFrame(paso);
    });
    return () => { cancelAnimationFrame(cuadro); e.textContent = String(hasta); };
  }, [hasta]);
  return <><span className="solo-lector">{hasta}</span><span ref={ref} aria-hidden="true">{hasta}</span></>;
}
