"use client";

import { createContext, useContext, useEffect, useRef, useState, type RefObject } from "react";

/** Un solo interruptor para todo lo que se mueve en la portada. */
const Contexto = createContext<{ activo: boolean; alternar: () => void }>({ activo: true, alternar: () => {} });

export function ProveedorMovimiento({ children }: { children: React.ReactNode }) {
  const [activo, setActivo] = useState(true);
  useEffect(() => {
    const preferencia = matchMedia("(prefers-reduced-motion: reduce)");
    const aplicar = () => setActivo(!preferencia.matches);
    aplicar();
    preferencia.addEventListener("change", aplicar);
    return () => preferencia.removeEventListener("change", aplicar);
  }, []);
  return <Contexto value={{ activo, alternar: () => setActivo((v) => !v) }}>{children}</Contexto>;
}

export const useMovimiento = () => useContext(Contexto);

export function useEnPantalla(ref: RefObject<Element | null>, margen = "0px") {
  const [dentro, setDentro] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observador = new IntersectionObserver(([e]) => setDentro(!!e?.isIntersecting), { rootMargin: margen });
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [ref, margen]);
  return dentro;
}

/** Recorre una lista de duraciones en bucle y devuelve el paso actual. */
export function useGuion(duraciones: readonly number[], corre: boolean, inicial = 0) {
  const [paso, setPaso] = useState(inicial);
  useEffect(() => {
    if (!corre) return;
    const id = setTimeout(() => setPaso((p) => (p + 1) % duraciones.length), duraciones[paso] ?? 1000);
    return () => clearTimeout(id);
  }, [corre, paso, duraciones]);
  return paso;
}

export function VideoFondo({ nombre, className, descripcion }: { nombre: string; className?: string; descripcion: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const cerca = useEnPantalla(ref, "300px");
  const { activo } = useMovimiento();
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (cerca && activo) void video.play().catch(() => {});
    else video.pause();
  }, [cerca, activo]);
  return (
    <video ref={ref} className={className} poster={`/media/${nombre}.webp`} muted loop playsInline preload="none" aria-label={descripcion}>
      <source src={`/media/${nombre}.mp4`} type="video/mp4" />
    </video>
  );
}

export function BotonMovimiento({ className }: { className?: string }) {
  const { activo, alternar } = useMovimiento();
  return (
    <button type="button" className={className} onClick={alternar} aria-label={activo ? "Pausar el movimiento" : "Reanudar el movimiento"}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        {activo ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /> : <path d="M7 4l13 8-13 8z" fill="currentColor" />}
      </svg>
    </button>
  );
}
