import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import type { Base } from "@/db/cliente";
import { facultades, intentos, materias, type Plan, preguntas, simulacroPreguntas, simulacros, temas } from "@/db/esquema";
import { azar, barajar } from "@/dominio/mezcla";
import { arbolDeTemas } from "./banco";
import { Fallo, type Sesion } from "./sesion";

const plan = z
  .array(z.object({ temaId: z.uuid(), cantidad: z.number().int("Las cantidades son números enteros.").min(0, "Las cantidades no pueden ser negativas.").max(200, "Son 200 preguntas por tema como máximo.") }))
  .transform((p) => p.filter((x) => x.cantidad > 0))
  .refine((p) => p.length > 0, "Pide al menos una pregunta de algún tema.")
  .refine((p) => p.reduce((n, x) => n + x.cantidad, 0) <= 300, "Un examen admite hasta 300 preguntas.")
  .refine((p) => new Set(p.map((x) => x.temaId)).size === p.length, "Hay un tema repetido.");
const regla = {
  minutos: z.number("Escribe cuántos minutos dura.").int("Los minutos van sin decimales.").min(1, "Debe durar al menos 1 minuto.").max(600, "Puede durar hasta 600 minutos."),
  puntosCorrecta: z.number("Escribe cuánto vale cada correcta.").positive("Cada correcta debe valer más de 0.").max(100, "Cada correcta puede valer hasta 100 puntos."),
  notaMinima: z.number("Escribe la nota mínima.").int("La nota mínima va sin decimales.").min(1, "La nota mínima va de 1 a 100.").max(100, "La nota mínima va de 1 a 100."),
  puntosIncorrecta: z.number("Escribe cuánto resta cada incorrecta, o 0.").min(0, "La resta se escribe sin signo menos.").max(100, "Cada incorrecta puede restar hasta 100 puntos."),
};

export const datosFacultad = z.object({ nombre: z.string().trim().min(3, "Escribe el nombre de la facultad.").max(80, "El nombre es muy largo."), ...regla, plan });
export type DatosFacultad = z.input<typeof datosFacultad>;

/** «2027-01-10T08:00» en hora de Bolivia, que todo el año es UTC−4. */
export const enBolivia = (v: string) => new Date(`${v}:00-04:00`);
const fecha = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Elige la fecha y la hora.");

export const datosSimulacro = z
  .object({
    facultadId: z.uuid("Elige una facultad."),
    titulo: z.string().trim().min(3, "Escribe un título.").max(100, "El título es muy largo."),
    modo: z.enum(["practica", "programado"]),
    abre: z.string(),
    cierra: z.string(),
    mezclar: z.boolean(),
    claveAlCerrar: z.boolean(),
    ...regla,
    plan,
  })
  .superRefine((d, c) => {
    if (d.modo === "practica") return;
    const mal = (message: string) => c.addIssue({ code: "custom", message });
    if (!fecha.safeParse(d.abre).success) return mal("Elige cuándo abre.");
    if (!fecha.safeParse(d.cierra).success) return mal("Elige cuándo cierra.");
    if (enBolivia(d.cierra) <= enBolivia(d.abre)) mal("Tiene que cerrar después de abrir.");
    else if (enBolivia(d.cierra) <= new Date()) mal("La hora de cierre ya pasó.");
  });
export type DatosSimulacro = z.input<typeof datosSimulacro>;

/* ---------- Facultades ---------- */

export const listarFacultades = async (db: Base) => (await db.select().from(facultades)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

export async function guardarFacultad(db: Base, s: Sesion, id: string | null, d: z.output<typeof datosFacultad>) {
  await exigirTemas(db, d.plan);
  const [repetida] = await db.select({ id: facultades.id }).from(facultades).where(and(sql`lower(${facultades.nombre}) = lower(${d.nombre})`, id ? ne(facultades.id, id) : undefined));
  if (repetida) throw new Fallo(409, "Ya hay una facultad con ese nombre.");
  if (!id) return (await db.insert(facultades).values({ institutoId: s.institutoId, ...d }).returning({ id: facultades.id }))[0]!.id;
  const r = await db.update(facultades).set(d).where(eq(facultades.id, id)).returning({ id: facultades.id });
  if (!r.length) throw new Fallo(404, "Esta facultad ya no existe.");
  return id;
}

async function exigirTemas(db: Base, p: Plan) {
  const hay = await db.select({ id: temas.id }).from(temas).where(inArray(temas.id, p.map((x) => x.temaId)));
  if (hay.length !== p.length) throw new Fallo(404, "Uno de los temas ya no existe. Vuelve a abrir esta página.");
}

/* ---------- Simulacros ---------- */

export async function crearSimulacro(db: Base, s: Sesion, d: z.output<typeof datosSimulacro>) {
  const [f] = await db.select({ id: facultades.id }).from(facultades).where(eq(facultades.id, d.facultadId));
  if (!f) throw new Fallo(404, "Esta facultad ya no existe.");
  await exigirTemas(db, d.plan);

  const arbol = await arbolDeTemas(db);
  const faltan = arbol.flatMap((m) => m.temas.flatMap((t) => {
    const pide = d.plan.find((x) => x.temaId === t.id)?.cantidad ?? 0;
    return pide > t.disponibles ? [`${m.nombre}, ${t.nombre}: ${pide - t.disponibles === 1 ? "falta 1" : `faltan ${pide - t.disponibles}`}`] : [];
  }));
  if (faltan.length) throw new Fallo(422, `No alcanzan las preguntas activas. ${faltan.join(". ")}.`);

  const activas = await db
    .select({ id: preguntas.id, temaId: preguntas.temaId })
    .from(preguntas)
    .innerJoin(temas, eq(temas.id, preguntas.temaId))
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .where(and(eq(preguntas.activa, true), inArray(preguntas.temaId, d.plan.map((x) => x.temaId))))
    .orderBy(asc(materias.orden), asc(temas.nombre), asc(preguntas.codigo));
  const r = azar(randomInt(2 ** 31 - 1));
  // Se recorre en el orden de las materias, para que cada una quede junta en el examen.
  const elegidas = [...new Set(activas.map((p) => p.temaId))].flatMap((t) => barajar(activas.filter((p) => p.temaId === t), r).slice(0, d.plan.find((x) => x.temaId === t)!.cantidad));

  const programado = d.modo === "programado";
  const [sim] = await db
    .insert(simulacros)
    .values({
      institutoId: s.institutoId, facultadId: d.facultadId, titulo: d.titulo, modo: d.modo, mezclar: d.mezclar, claveAlCerrar: d.claveAlCerrar, minutos: d.minutos, puntosCorrecta: d.puntosCorrecta, puntosIncorrecta: d.puntosIncorrecta, notaMinima: d.notaMinima,
      abre: programado ? enBolivia(d.abre) : new Date(), cierra: programado ? enBolivia(d.cierra) : null,
    })
    .returning({ id: simulacros.id });
  await db.insert(simulacroPreguntas).values(elegidas.map((p, orden) => ({ institutoId: s.institutoId, simulacroId: sim!.id, preguntaId: p.id, orden })));
  return { id: sim!.id, preguntas: elegidas.length };
}

export type Estado = "abierto" | "proximo" | "terminado" | "practica";
export type ResumenSimulacro = { id: string; titulo: string; facultad: string; minutos: number; abre: Date; cierra: Date | null; estado: Estado; preguntas: number; entregados: number; rindiendo: number; promedio: number | null };

export async function resumenSimulacros(db: Base, ahora = new Date()): Promise<ResumenSimulacro[]> {
  const np = db.select({ id: simulacroPreguntas.simulacroId, n: count().as("np") }).from(simulacroPreguntas).groupBy(simulacroPreguntas.simulacroId).as("p");
  const it = db
    .select({
      id: intentos.simulacroId,
      entregados: sql<number>`count(*) filter (where ${intentos.entregado} is not null)`.as("entregados"),
      rindiendo: sql<number>`count(*) filter (where ${intentos.entregado} is null)`.as("rindiendo"),
      promedio: sql<number | null>`avg(${intentos.correctas})`.as("promedio"),
    })
    .from(intentos)
    .groupBy(intentos.simulacroId)
    .as("i");
  const filas = await db
    .select({ s: simulacros, facultad: facultades.nombre, n: np.n, entregados: it.entregados, rindiendo: it.rindiendo, promedio: it.promedio })
    .from(simulacros)
    .innerJoin(facultades, eq(facultades.id, simulacros.facultadId))
    .leftJoin(np, eq(np.id, simulacros.id))
    .leftJoin(it, eq(it.id, simulacros.id))
    .orderBy(desc(simulacros.abre));
  return filas.map(({ s, ...f }) => ({
    id: s.id, titulo: s.titulo, facultad: f.facultad, minutos: s.minutos, abre: s.abre, cierra: s.cierra,
    estado: s.modo === "practica" ? "practica" : s.abre > ahora ? "proximo" : s.cierra && s.cierra <= ahora ? "terminado" : "abierto",
    preguntas: Number(f.n ?? 0), entregados: Number(f.entregados ?? 0), rindiendo: Number(f.rindiendo ?? 0), promedio: f.promedio === null ? null : Number(f.promedio),
  }));
}
