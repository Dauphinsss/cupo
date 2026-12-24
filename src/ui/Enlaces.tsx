"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Enlaces({ enlaces }: { enlaces: [string, string][] }) {
  const ruta = usePathname();
  const actual = enlaces.map(([h]) => h).filter((h) => ruta === h || ruta.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return <nav aria-label="Secciones">{enlaces.map(([h, t]) => <Link key={h} href={h} aria-current={h === actual ? "page" : undefined}>{t}</Link>)}</nav>;
}
