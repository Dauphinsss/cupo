"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Páginas que cuelgan de otra sección del menú. */
const DENTRO_DE: [string, string][] = [["/panel/importar", "/panel/preguntas"], ["/panel/facultades", "/panel/simulacros"], ["/resultado", "/alumno"]];

export function Enlaces({ enlaces }: { enlaces: [string, string][] }) {
  const aqui = usePathname();
  const ruta = DENTRO_DE.find(([p]) => aqui.startsWith(p))?.[1] ?? aqui;
  const actual = enlaces.map(([h]) => h).filter((h) => ruta === h || ruta.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  const nav = useRef<HTMLElement>(null);
  // En celular el menú se desliza: se lleva la sección actual a la vista sin mover la página.
  // biome-ignore lint/correctness/useExhaustiveDependencies: se repite al cambiar de sección
  useEffect(() => {
    const a = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (a && nav.current) nav.current.scrollLeft = a.offsetLeft - nav.current.offsetLeft - 24;
  }, [actual]);
  return <nav ref={nav} aria-label="Secciones">{enlaces.map(([h, t]) => <Link key={h} href={h} aria-current={h === actual ? "page" : undefined}>{t}</Link>)}</nav>;
}
