"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { enAccion } from "@/servidor/banco";
import { conSesion } from "@/servidor/sesion";
import { type DatosFacultad, datosFacultad, guardarFacultad } from "@/servidor/simulacros";

export async function guardar(id: string | null, datos: DatosFacultad) {
  return enAccion(async () => {
    const d = datosFacultad.parse(datos);
    const cual = id === null ? null : z.uuid("Esta facultad no existe.").parse(id);
    const nuevo = await conSesion("docente", (db, s) => guardarFacultad(db, s, cual, d));
    revalidatePath("/panel", "layout");
    return { id: nuevo };
  });
}
