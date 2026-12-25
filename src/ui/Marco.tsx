import Link from "next/link";
import { salir } from "@/app/acciones";
import { textoSobre } from "@/dominio/formato";
import type { Sesion } from "@/servidor/sesion";
import { type Enlace, Enlaces } from "./Enlaces";
import { Icono } from "./Iconos";
import { Paso } from "./Paso";

export const estiloMarca = (color: string) => ({ "--marca": color, "--sobre-marca": textoSobre(color) }) as React.CSSProperties;

export const MENU_ALUMNO: Enlace[] = [{ a: "/alumno", texto: "Simulacros", icono: "simulacros" }, { a: "/repaso", texto: "Repaso", icono: "repaso" }];

export function Marco({ sesion, enlaces, children }: { sesion: Sesion; enlaces: Enlace[]; children: React.ReactNode }) {
  return (
    <div className="app" style={estiloMarca(sesion.instituto.color)}>
      <header className="cabecera">
        <Link href={enlaces[0]!.a} className="instituto"><i aria-hidden="true" />{sesion.instituto.nombre}</Link>
        <Enlaces enlaces={enlaces} />
        <form action={salir}><button type="submit"><Icono de="salir" /><span>Salir</span></button></form>
      </header>
      <Paso>{children}</Paso>
    </div>
  );
}
