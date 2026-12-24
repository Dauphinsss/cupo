import Link from "next/link";
import { textoSobre } from "@/dominio/formato";
import type { Sesion } from "@/servidor/sesion";
import { salir } from "@/app/acciones";
import { Enlaces } from "./Enlaces";

export const estiloMarca = (color: string) => ({ "--marca": color, "--sobre-marca": textoSobre(color) }) as React.CSSProperties;

export function Marco({ sesion, enlaces, children }: { sesion: Sesion; enlaces: [string, string][]; children: React.ReactNode }) {
  return (
    <div className="app" style={estiloMarca(sesion.instituto.color)}>
      <header className="cabecera">
        <Link href={enlaces[0]![0]} className="instituto"><i aria-hidden="true" />{sesion.instituto.nombre}</Link>
        <Enlaces enlaces={enlaces} />
        <form action={salir}><button type="submit">Salir</button></form>
      </header>
      <main className="hoja-app">{children}</main>
    </div>
  );
}
