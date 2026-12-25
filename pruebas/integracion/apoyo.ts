import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as e from "@/db/esquema";
import type { Sesion } from "@/servidor/sesion";

if (!process.env.DATABASE_URL?.includes("cupo_prueba")) throw new Error("Las pruebas de integración solo corren contra la base cupo_prueba.");

/** Entra como dueño, sin políticas por fila: sirve para preparar datos y para mirar qué quedó de verdad. */
export const dueno = new pg.Pool({ connectionString: process.env.PRUEBA_URL_DUENO, max: 4 });
export const db = drizzle(dueno, { schema: e });

export const HORA = 3_600_000;
let n = 0;

/** Un instituto con al menos una fila en cada tabla. La correcta de la pregunta i es la opción i % 4. */
export async function crearInstituto() {
  const slug = `inst-${++n}-${Date.now()}`;
  const [ins] = await db.insert(e.institutos).values({ slug, nombre: `Instituto ${n}`, color: "#112233" }).returning();
  const institutoId = ins!.id;
  const [mat] = await db.insert(e.materias).values({ institutoId, nombre: "Física" }).returning();
  const tms = await db.insert(e.temas).values(["Calor", "Fluidos"].map((nombre) => ({ institutoId, materiaId: mat!.id, nombre }))).returning();
  const [img] = await db.insert(e.imagenes).values({ institutoId, tipo: "image/png", bytes: Buffer.from([1, 2, 3]) }).returning();
  const pregs = await db.insert(e.preguntas).values(Array.from({ length: 8 }, (_, i) => ({
    institutoId, temaId: tms[i % 2]!.id, codigo: `P-${i}`, enunciado: `Enunciado ${i} con $x^${i}$`, imagenId: i === 0 ? img!.id : null,
    opciones: ["a", "b", "c", "d"].map((texto) => ({ texto: `${texto}${i}` })), correcta: i % 4, explicacion: `SECRETO-EXPLICACION-${i}`,
  }))).returning();
  const [fac] = await db.insert(e.facultades).values({ institutoId, nombre: "Tecnología", minutos: 60, plan: [{ temaId: tms[0]!.id, cantidad: 3 }] }).returning();
  const alumno = await crearAlumno(institutoId, ins!);
  const sim = await crearSimulacro({ institutoId, facultadId: fac!.id, preguntas: pregs.slice(0, 6) });

  // Una fila en las tablas que se llenan con el uso, para que la prueba de aislamiento no compare vacío con vacío.
  const [it] = await db.insert(e.intentos).values({ institutoId, simulacroId: sim.id, alumnoId: (await crearAlumno(institutoId, ins!)).usuarioId, semilla: 1, limite: new Date(Date.now() + HORA) }).returning();
  await db.insert(e.respuestas).values({ institutoId, intentoId: it!.id, preguntaId: pregs[0]!.id, opcion: 0, secuencia: 1 });
  await db.insert(e.repasos).values({ institutoId, alumnoId: it!.alumnoId, preguntaId: pregs[0]!.id, toca: new Date() });
  await db.insert(e.sesiones).values({ institutoId, usuarioId: it!.alumnoId, huella: `huella-${slug}`, vence: new Date(Date.now() + HORA) });
  return { ...ins!, institutoId, materia: mat!, temas: tms, preguntas: pregs, facultadId: fac!.id, alumno, simulacro: sim, imagen: img! };
}
export type Escuela = Awaited<ReturnType<typeof crearInstituto>>;

export async function crearAlumno(institutoId: string, instituto: { nombre: string; color: string; slug: string }, extra: Partial<typeof e.usuarios.$inferInsert> = {}): Promise<Sesion> {
  const [u] = await db.insert(e.usuarios).values({ institutoId, rol: "alumno", usuario: `u-${++n}`, nombre: `Alumno ${n}`, apodo: `Apodo ${n}`, ...extra }).returning();
  return { usuarioId: u!.id, institutoId, rol: "alumno", nombre: u!.nombre, apodo: u!.apodo, invitado: u!.invitado, instituto };
}

export async function crearSimulacro(o: { institutoId: string; facultadId: string; preguntas: { id: string }[] } & Partial<typeof e.simulacros.$inferInsert>) {
  const { preguntas, ...resto } = o;
  const [s] = await db.insert(e.simulacros).values({ titulo: "Simulacro", modo: "programado", abre: new Date(Date.now() - HORA), minutos: 60, puntosCorrecta: 1, puntosIncorrecta: 0, ...resto }).returning();
  await db.insert(e.simulacroPreguntas).values(preguntas.map((p, orden) => ({ institutoId: o.institutoId, simulacroId: s!.id, preguntaId: p.id, orden })));
  return s!;
}

export const intentoDe = async (id: string) => (await db.select().from(e.intentos).where(eq(e.intentos.id, id)))[0]!;
export const respuestasDe = async (id: string) => new Map((await db.select().from(e.respuestas).where(eq(e.respuestas.intentoId, id))).map((r) => [r.preguntaId, r]));
export const marca = (preguntaId: string, opcion: number | null, secuencia = 1) => ({ preguntaId, opcion, marcada: false, tiempoMs: 1000, secuencia });
