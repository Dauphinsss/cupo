import type { Metadata } from "next";
import { conInstituto } from "@/db/cliente";
import { fechaCorta } from "@/dominio/formato";
import { listaAlumnos } from "@/servidor/alumnos";
import { exigir } from "@/servidor/sesion";
import { NuevoAlumno } from "./Formularios";
import { Lista } from "./Lista";

export const metadata: Metadata = { title: "Alumnos" };

export default async function Alumnos() {
  const s = await exigir("docente");
  const filas = await conInstituto(s.institutoId, listaAlumnos);
  return (
    <>
      <div className="entrada"><div><h1>Alumnos</h1><p>El porcentaje junta las correctas de todos sus simulacros entregados.</p></div></div>
      <NuevoAlumno />
      <Lista filas={filas.map((f) => ({ id: f.id, nombre: f.nombre, usuario: f.usuario, apodo: f.apodo, rendidos: f.rendidos, porcentaje: f.aciertos === null ? null : Math.round(f.aciertos * 100), ultimo: f.ultimo ? fechaCorta(f.ultimo) : "" }))} />
    </>
  );
}
