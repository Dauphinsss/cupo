import { exigir } from "@/servidor/sesion";
import type { Enlace } from "@/ui/Enlaces";
import { Marco } from "@/ui/Marco";

const MENU: Enlace[] = [
  { a: "/panel", texto: "Inicio", icono: "inicio" },
  { a: "/panel/simulacros", texto: "Simulacros", icono: "simulacros" },
  { a: "/panel/preguntas", texto: "Preguntas", icono: "preguntas" },
  { a: "/panel/alumnos", texto: "Alumnos", icono: "alumnos" },
  { a: "/panel/ajustes", texto: "Ajustes", icono: "ajustes" },
];

export default async function Panel({ children }: { children: React.ReactNode }) {
  return <Marco sesion={await exigir("docente")} enlaces={MENU}>{children}</Marco>;
}
