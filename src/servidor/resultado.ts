import "server-only";
import { and, asc, eq, isNotNull, or } from "drizzle-orm";
import { type Base, conInstituto } from "@/db/cliente";
import { facultades, intentos, materias, preguntas, respuestas, simulacroPreguntas, simulacros, temas, usuarios } from "@/db/esquema";
import { versionDe } from "@/dominio/mezcla";
import { calificar } from "@/dominio/puntaje";
import { claveOcultaHasta } from "@/dominio/reloj";
import type { Sesion } from "./sesion";

export type Puesto = { lugar: number; apodo: string; puntaje: number; ms: number; yo: boolean };

/** Resultado de un intento propio. `null` si no existe o es de otro alumno. */
export function leerResultado(ses: Sesion, intentoId: string) {
  return conInstituto(ses.institutoId, async (db) => {
    const [f] = await db
      .select({ i: intentos, s: simulacros, facultad: facultades.nombre, cupos: facultades.cupos })
      .from(intentos)
      .innerJoin(simulacros, eq(simulacros.id, intentos.simulacroId))
      .innerJoin(facultades, eq(facultades.id, simulacros.facultadId))
      .where(and(eq(intentos.id, intentoId), eq(intentos.alumnoId, ses.usuarioId)));
    if (!f) return null;
    if (!f.i.entregado) return { pendiente: f.s.id };
    const filas = await db
      .select({ p: preguntas, tema: temas.nombre, materia: materias.nombre })
      .from(simulacroPreguntas)
      .innerJoin(preguntas, eq(preguntas.id, simulacroPreguntas.preguntaId))
      .innerJoin(temas, eq(temas.id, preguntas.temaId))
      .innerJoin(materias, eq(materias.id, temas.materiaId))
      .where(eq(simulacroPreguntas.simulacroId, f.s.id))
      .orderBy(asc(simulacroPreguntas.orden));
    const suyas = new Map((await db.select().from(respuestas).where(eq(respuestas.intentoId, intentoId))).map((r) => [r.preguntaId, r]));
    // Mismo orden y mismas letras que vio al rendir.
    const lista = versionDe(filas.map((x) => ({ ...x.p, tema: x.tema, materia: x.materia })), f.i.semilla, f.s.mezclar).map((p, i) => {
      const r = suyas.get(p.id);
      const opcion = r?.opcion ?? null;
      return { ...p, numero: i + 1, opcion, ms: r?.tiempoMs ?? 0, tipo: opcion === null ? ("-" as const) : opcion === p.correcta ? ("c" as const) : ("x" as const) };
    });
    const nota = calificar(lista, new Map(lista.map((p) => [p.id, p.opcion])), f.s);
    // Mientras otros rinden, se ve el puntaje pero no qué respuestas estaban bien.
    const ocultaHasta = claveOcultaHasta(f.s, new Date());
    return { intento: f.i, simulacro: f.s, facultad: f.facultad, cupos: f.cupos, ocultaHasta, lista: ocultaHasta ? [] : lista, nota, ranking: await ranking(db, f.s.id, ses.usuarioId) };
  });
}

/** Un lugar por alumno, con su mejor intento. A igual puntaje va primero quien tardó menos. Solo apodos. */
export async function ranking(db: Base, simulacroId: string, yo: string) {
  const todos = await db
    .select({ alumnoId: intentos.alumnoId, apodo: usuarios.apodo, puntaje: intentos.puntaje, inicio: intentos.inicio, entregado: intentos.entregado })
    .from(intentos)
    .innerJoin(usuarios, eq(usuarios.id, intentos.alumnoId))
    .where(and(eq(intentos.simulacroId, simulacroId), isNotNull(intentos.entregado), or(eq(usuarios.invitado, false), eq(usuarios.id, yo))));
  const mejores = new Map<string, Omit<Puesto, "lugar">>();
  for (const t of todos) {
    const c = { apodo: t.apodo, puntaje: t.puntaje ?? 0, ms: t.entregado!.getTime() - t.inicio.getTime(), yo: t.alumnoId === yo };
    const m = mejores.get(t.alumnoId);
    if (!m || orden(c, m) < 0) mejores.set(t.alumnoId, c);
  }
  const puestos: Puesto[] = [...mejores.values()].sort(orden).map((p, i) => ({ ...p, lugar: i + 1 }));
  return { total: puestos.length, primeros: puestos.slice(0, 10), mio: puestos.find((p) => p.yo)! };
}
const orden = (a: { puntaje: number; ms: number }, b: { puntaje: number; ms: number }) => b.puntaje - a.puntaje || a.ms - b.ms;
