import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { gzipSync } from "node:zlib";
import { asc, eq } from "drizzle-orm";
import { type Base, conInstituto } from "@/db/cliente";
import { materias, preguntas, simulacroPreguntas, simulacros, temas } from "@/db/esquema";
import type { Calificable } from "@/dominio/puntaje";
import { aHtml } from "@/dominio/texto";

/**
 * Las preguntas de un simulacro se arman una vez y se sirven desde memoria.
 * Cuando empiezan mil alumnos a la vez, la base solo registra quién empezó.
 */
export type PreguntaExamen = { id: string; materia: string; html: string; imagen: string | null; opciones: string[] };
type Copia = { gz: Buffer; json: string; claves: Calificable[] };

const global_ = globalThis as unknown as { copias?: Map<string, Promise<Copia>> };
const copias = (global_.copias ??= new Map());
const SECRETO = process.env.SECRETO ?? "solo-para-desarrollo";
if (process.env.NODE_ENV === "production" && !process.env.SECRETO && process.env.NEXT_PHASE !== "phase-production-build") console.warn("Falta SECRETO: se usa uno de desarrollo.");

/** Permiso firmado para bajar el contenido sin volver a consultar la base. */
export const paseDe = (institutoId: string, simulacroId: string, version: number) =>
  createHmac("sha256", SECRETO).update(`${institutoId}/${simulacroId}/${version}`).digest("base64url");

export function paseValido(institutoId: string, simulacroId: string, version: number, pase: string) {
  const a = Buffer.from(paseDe(institutoId, simulacroId, version));
  const b = Buffer.from(pase);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function copiaDe(institutoId: string, simulacroId: string, version: number, db?: Base): Promise<Copia> {
  const k = `${institutoId}/${simulacroId}/${version}`;
  let c = copias.get(k);
  if (!c) {
    // Se guarda la promesa: si llegan mil a la vez, todos esperan la misma consulta.
    c = db ? armar(db, simulacroId) : conInstituto(institutoId, (d) => armar(d, simulacroId));
    c.catch(() => copias.delete(k));
    copias.set(k, c);
    if (copias.size > 200) copias.delete(copias.keys().next().value!);
  }
  return c;
}

async function armar(db: Base, simulacroId: string): Promise<Copia> {
  const filas = await db
    .select({ id: preguntas.id, enunciado: preguntas.enunciado, imagenId: preguntas.imagenId, opciones: preguntas.opciones, correcta: preguntas.correcta, tema: temas.nombre, materia: materias.nombre })
    .from(simulacroPreguntas)
    .innerJoin(preguntas, eq(preguntas.id, simulacroPreguntas.preguntaId))
    .innerJoin(temas, eq(temas.id, preguntas.temaId))
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .where(eq(simulacroPreguntas.simulacroId, simulacroId))
    .orderBy(asc(simulacroPreguntas.orden));
  // Aquí no viajan ni la correcta ni la explicación: se ven recién al entregar.
  const lista: PreguntaExamen[] = filas.map((f) => ({
    id: f.id, materia: f.materia, html: aHtml(f.enunciado), imagen: f.imagenId ? `/api/imagenes/${f.imagenId}` : null, opciones: f.opciones.map((o) => aHtml(o.texto)),
  }));
  const json = JSON.stringify(lista);
  return { json, gz: gzipSync(json), claves: filas.map((f) => ({ id: f.id, correcta: f.correcta, materia: f.materia, tema: f.tema })) };
}

export const versionActual = async (db: Base, simulacroId: string) =>
  (await db.select({ version: simulacros.version }).from(simulacros).where(eq(simulacros.id, simulacroId)))[0]?.version;
