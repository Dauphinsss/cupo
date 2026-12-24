"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { archivarPregunta, borrarPregunta, datosPregunta, type DatosPregunta, enAccion, guardarPregunta } from "@/servidor/banco";
import { conSesion } from "@/servidor/sesion";

const uuid = z.uuid("Esta pregunta no existe.");

export async function guardar(id: string | null, datos: DatosPregunta) {
  return enAccion(async () => {
    const d = datosPregunta.parse(datos);
    const cual = id === null ? null : uuid.parse(id);
    const nuevo = await conSesion("docente", (db, s) => guardarPregunta(db, s, cual, d));
    revalidatePath("/panel", "layout");
    return { id: nuevo };
  });
}

export async function archivar(id: string, activa: boolean) {
  return enAccion(async () => {
    const [i, a] = [uuid.parse(id), z.boolean().parse(activa)];
    await conSesion("docente", (db) => archivarPregunta(db, i, a));
    revalidatePath("/panel", "layout");
    return {};
  });
}

export async function borrar(id: string) {
  return enAccion(async () => {
    const i = uuid.parse(id);
    await conSesion("docente", (db) => borrarPregunta(db, i));
    revalidatePath("/panel", "layout");
    return {};
  });
}
