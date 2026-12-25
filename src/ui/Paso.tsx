"use client";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

/** Anima el cambio de página. Cambiar un filtro no cuenta, porque la ruta es la misma. */
export function Paso({ children }: { children: React.ReactNode }) {
  return <ViewTransition key={usePathname()} enter="entra" exit="sale" default="none"><main className="hoja-app">{children}</main></ViewTransition>;
}
