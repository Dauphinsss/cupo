import { and, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Base, conInstituto, fondo } from "@/db/cliente";
import { preguntas, repasos, simulacros } from "@/db/esquema";
import { guardarPregunta } from "@/servidor/banco";
import { empezar, entregar, type Inicio } from "@/servidor/intentos";
import { contestarRepaso, porRepasar } from "@/servidor/repaso";
import { leerResultado } from "@/servidor/resultado";
import type { Sesion } from "@/servidor/sesion";
import { crearAlumno, crearInstituto, crearSimulacro, db as todo, dueno, type Escuela, HORA, intentoDe, marca } from "./apoyo";

let x: Escuela;
beforeAll(async () => { x = await crearInstituto(); });
afterAll(async () => { await fondo.end(); await dueno.end(); });

const en = <T,>(s: Sesion, f: (db: Base) => Promise<T>) => conInstituto(s.institutoId, f);
const DIA = 24 * HORA;

/** Rinde con la opción que diga `elige` para cada pregunta. */
async function rendir(simulacroId: string, elige: (i: number) => number | null) {
  const s = await crearAlumno(x.institutoId, x);
  const { intentoId } = (await en(s, (db) => empezar(db, s, simulacroId))) as Inicio;
  await en(s, (db) => entregar(db, s, intentoId, x.preguntas.slice(0, 6).map((p, i) => marca(p.id, elige(i)))));
  return { s, intentoId };
}
const simulacro = (extra: object) => crearSimulacro({ institutoId: x.institutoId, facultadId: x.facultadId, preguntas: x.preguntas.slice(0, 6), ...extra });

describe("respuestas ocultas mientras el simulacro sigue abierto", () => {
  it("se ve el puntaje, pero no la clave, ni en el resultado ni en el repaso; al cerrar se ve todo", async () => {
    const cierra = new Date(Date.now() + 2 * HORA);
    const sim = await simulacro({ cierra });
    const { s, intentoId } = await rendir(sim.id, () => 0);
    const antes = (await leerResultado(s, intentoId))!;
    expect(antes).toMatchObject({ ocultaHasta: cierra, lista: [], nota: { correctas: 2, total: 6 } });
    expect(JSON.stringify(antes)).not.toContain("SECRETO-EXPLICACION");
    expect(await en(s, (db) => porRepasar(db, s.usuarioId, true))).toEqual([]);
    await expect(en(s, (db) => contestarRepaso(db, s.usuarioId, x.preguntas[1]!.id, 1))).rejects.toMatchObject({ estado: 404 });
    const [r] = await todo.select().from(repasos).where(eq(repasos.alumnoId, s.usuarioId)).limit(1);
    expect(r!.toca.getTime()).toBe(cierra.getTime() + DIA);

    await todo.update(simulacros).set({ cierra: new Date(Date.now() - 1000) }).where(eq(simulacros.id, sim.id));
    const luego = (await leerResultado(s, intentoId))!;
    expect(luego).toMatchObject({ ocultaHasta: null });
    expect("lista" in luego && luego.lista).toHaveLength(6);
    expect(await en(s, (db) => porRepasar(db, s.usuarioId, true))).toHaveLength(4);
  });
  it("si el docente lo permite, se ve todo al entregar", async () => {
    const { s, intentoId } = await rendir((await simulacro({ cierra: new Date(Date.now() + HORA), claveAlCerrar: false })).id, () => 0);
    expect(await leerResultado(s, intentoId)).toMatchObject({ ocultaHasta: null });
  });
});

it("al corregir la respuesta de una pregunta se recalculan los exámenes entregados", async () => {
  const sim = await simulacro({ puntosCorrecta: 2, puntosIncorrecta: 0.5, claveAlCerrar: false });
  // La correcta de la pregunta i es i % 4. Uno acierta todas; otro acierta todas menos la 0, donde marca la 2; otro deja la 0 en blanco.
  const [bien, casi, blanco] = [await rendir(sim.id, (i) => i % 4), await rendir(sim.id, (i) => (i ? i % 4 : 2)), await rendir(sim.id, (i) => (i ? i % 4 : null))];
  const nota = async (r: { intentoId: string }) => { const i = await intentoDe(r.intentoId); return [i.correctas, i.incorrectas, i.puntaje]; };
  expect([await nota(bien), await nota(casi), await nota(blanco)]).toEqual([[6, 0, 12], [5, 1, 9.5], [5, 0, 10]]);

  const p = x.preguntas[0]!;
  await en(bien.s, (db) => guardarPregunta(db, bien.s, p.id, { codigo: p.codigo, temaId: p.temaId, materiaNueva: "", temaNuevo: "", enunciado: p.enunciado, imagenId: p.imagenId, opciones: p.opciones.map((o) => o.texto), correcta: 2, explicacion: p.explicacion }));
  expect([await nota(bien), await nota(casi), await nota(blanco)]).toEqual([[5, 1, 9.5], [6, 0, 12], [5, 0, 10]]);
  const repasa = async (s: Sesion) => (await todo.select().from(repasos).where(and(eq(repasos.alumnoId, s.usuarioId), eq(repasos.preguntaId, p.id)))).length;
  expect([await repasa(bien.s), await repasa(casi.s), await repasa(blanco.s)]).toEqual([1, 0, 1]);
});

it("varios docentes guardan preguntas a la vez y cada una recibe su propio código", async () => {
  const s = x.alumno;
  const nueva = (i: number) => en(s, (db) => guardarPregunta(db, s, null, { codigo: "", temaId: null, materiaNueva: "Materia nueva", temaNuevo: "Tema nuevo", enunciado: `Nueva ${i}`, imagenId: null, opciones: ["sí", "no"], correcta: 0, explicacion: "Porque sí." }));
  const ids = await Promise.all(Array.from({ length: 8 }, (_, i) => nueva(i)));
  const filas = await todo.select({ codigo: preguntas.codigo, temaId: preguntas.temaId }).from(preguntas).where(inArray(preguntas.id, ids));
  expect(new Set(filas.map((f) => f.codigo)).size).toBe(8);
  expect(new Set(filas.map((f) => f.temaId)).size).toBe(1);
});
