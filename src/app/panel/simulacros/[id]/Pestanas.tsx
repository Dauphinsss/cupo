"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Pestanas({ base }: { base: string }) {
  const ruta = usePathname();
  return (
    <nav className="pestanas" aria-label="Partes del simulacro">
      {([[base, "Sala en vivo"], [`${base}/analisis`, "Análisis"], [`${base}/resultados`, "Resultados"]] as const).map(([h, t]) => (
        <Link key={h} href={h} aria-current={ruta === h} scroll={false}>{t}</Link>
      ))}
    </nav>
  );
}
