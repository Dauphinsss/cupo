"use server";

import { revalidatePath } from "next/cache";
import { enAccion } from "@/servidor/banco";
import { conSesion } from "@/servidor/sesion";
import { crearSimulacro, type DatosSimulacro, datosSimulacro } from "@/servidor/simulacros";

export async function crear(datos: DatosSimulacro) {
  return enAccion(async () => {
    const d = datosSimulacro.parse(datos);
    const r = await conSesion("docente", (db, s) => crearSimulacro(db, s, d));
    revalidatePath("/panel", "layout");
    revalidatePath("/alumno");
    return r;
  });
}
