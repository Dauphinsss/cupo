"use client";
import { useEffect, useRef } from "react";

/** En celular las pestañas se deslizan de lado: al abrir, la elegida queda a la vista. */
export function Pestanas({ nombre, elegida, children }: { nombre: string; elegida: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: se repite al cambiar de pestaña
  useEffect(() => {
    const n = ref.current, a = n?.querySelector<HTMLElement>('[aria-current="true"]');
    if (n && a) n.scrollTo({ left: a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
  }, [elegida]);
  return <nav ref={ref} className="pestanas" aria-label={nombre}>{children}</nav>;
}
