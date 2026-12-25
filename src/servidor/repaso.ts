import "server-only";
import { and, asc, count, eq, gt, lte, sql } from "drizzle-orm";
import type { Base } from "@/db/cliente";
import { materias, preguntas, repasos, temas } from "@/db/esquema";
import { azar, barajar } from "@/dominio/mezcla";
import { siguienteRepaso } from "@/dominio/repaso";
import { aHtml } from "@/dominio/texto";
import { Fallo } from "./sesion";

export type PreguntaRepaso = { id: string; materia: string; tema: string; html: string; imagen: string | null; opciones: { indice: number; html: string }[] };
export type Correccion = { acierto: boolean; correcta: number; explicacion: string; toca: number | null; adelantada: boolean };

/** Las preguntas de un examen todavía abierto no se repasan: el repaso muestra la correcta. */
const yaSePuedeVer = (ahora: Date) => sql`not exists (
  select 1 from simulacro_preguntas sp join simulacros s on s.id = sp.simulacro_id
  where sp.pregunta_id = ${repasos.preguntaId} and s.modo = 'programado' and s.clave_al_cerrar and s.abre <= ${ahora} and s.cierra > ${ahora})`;

/** Las que tocan hoy, o las próximas si el alumno quiere adelantar. No incluye cuál es la correcta. */
export async function porRepasar(db: Base, alumnoId: string, adelantar: boolean, ahora = new Date()): Promise<PreguntaRepaso[]> {
  const filas = await db
    .select({ p: preguntas, tema: temas.nombre, materia: materias.nombre })
    .from(repasos)
    .innerJoin(preguntas, eq(preguntas.id, repasos.preguntaId))
    .innerJoin(temas, eq(temas.id, preguntas.temaId))
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .where(and(eq(repasos.alumnoId, alumnoId), (adelantar ? gt : lte)(repasos.toca, ahora), yaSePuedeVer(ahora)))
    .orderBy(asc(repasos.toca), asc(preguntas.codigo))
    .limit(adelantar ? 10 : 20);
  const r = azar(ahora.getTime());
  return filas.map(({ p, tema, materia }) => ({
    id: p.id, materia, tema, html: aHtml(p.enunciado), imagen: p.imagenId ? `/api/imagenes/${p.imagenId}` : null,
    opciones: barajar(p.opciones.map((o, indice) => ({ indice, html: aHtml(o.texto) })), r),
  }));
}

export async function agendaDe(db: Base, alumnoId: string, ahora = new Date()) {
  const [tocan] = await db.select({ n: count() }).from(repasos).where(and(eq(repasos.alumnoId, alumnoId), lte(repasos.toca, ahora), yaSePuedeVer(ahora)));
  const [proxima] = await db.select({ toca: repasos.toca }).from(repasos).where(and(eq(repasos.alumnoId, alumnoId), gt(repasos.toca, ahora))).orderBy(asc(repasos.toca)).limit(1);
  const [total] = await db.select({ n: count() }).from(repasos).where(eq(repasos.alumnoId, alumnoId));
  return { tocan: tocan!.n, proxima: proxima?.toca ?? null, total: total!.n };
}

export async function contestarRepaso(db: Base, alumnoId: string, preguntaId: string, opcion: number, ahora = new Date()): Promise<Correccion> {
  const cual = and(eq(repasos.alumnoId, alumnoId), eq(repasos.preguntaId, preguntaId), yaSePuedeVer(ahora));
  const [f] = await db.select({ escalon: repasos.escalon, toca: repasos.toca, correcta: preguntas.correcta, explicacion: preguntas.explicacion }).from(repasos).innerJoin(preguntas, eq(preguntas.id, repasos.preguntaId)).where(cual).for("update", { of: repasos });
  if (!f) throw new Fallo(404, "Esta pregunta ya no está en tu repaso.");
  const acierto = opcion === f.correcta;
  const adelantada = f.toca > ahora;
  const base = { acierto, correcta: f.correcta, explicacion: aHtml(f.explicacion), adelantada };
  // Acertar antes de tiempo no la da por aprendida: se vuelve a preguntar en su fecha.
  if (adelantada && acierto) return { ...base, toca: f.toca.getTime() };
  const s = siguienteRepaso(f.escalon, acierto, ahora);
  if (s) await db.update(repasos).set(s).where(cual);
  else await db.delete(repasos).where(cual);
  return { ...base, toca: s?.toca.getTime() ?? null };
}
