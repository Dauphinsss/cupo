"use server";
import { esUuid } from "@/db/cliente";
import { type Correccion, contestarRepaso } from "@/servidor/repaso";
import { conSesion, Fallo } from "@/servidor/sesion";

export async function contestar(preguntaId: string, opcion: number): Promise<Correccion | { error: string }> {
  if (!esUuid(preguntaId) || !Number.isInteger(opcion) || opcion < 0 || opcion > 4) return { error: "La respuesta no es válida." };
  try {
    return await conSesion("alumno", (db, s) => contestarRepaso(db, s.usuarioId, preguntaId, opcion));
  } catch (e) {
    if (e instanceof Fallo) return { error: e.message };
    throw e;
  }
}
