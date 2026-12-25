"use client";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { Icono } from "./Iconos";

export type Enlace = { a: string; texto: string; icono: Icono };

/** Páginas que cuelgan de otra sección del menú. */
const DENTRO_DE: [string, string][] = [["/panel/importar", "/panel/preguntas"], ["/panel/facultades", "/panel/simulacros"], ["/resultado", "/alumno"]];

export function Enlaces({ enlaces }: { enlaces: Enlace[] }) {
  const aqui = usePathname();
  const ruta = DENTRO_DE.find(([p]) => aqui.startsWith(p))?.[1] ?? aqui;
  const actual = enlaces.map((e) => e.a).filter((h) => ruta === h || ruta.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return (
    <nav className="menu" aria-label="Secciones">
      {enlaces.map((e) => (
        <Link key={e.a} href={e.a} aria-current={e.a === actual ? "page" : undefined}><Icono de={e.icono} />{e.texto}<Abriendo /></Link>
      ))}
    </nav>
  );
}

function Abriendo() {
  const { pending } = useLinkStatus();
  return <i className="abriendo" data-si={pending} aria-hidden="true" />;
}
