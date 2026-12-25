import "server-only";
import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import type { Base } from "@/db/cliente";
import { intentos, materias, preguntas, simulacroPreguntas, temas, usuarios } from "@/db/esquema";
import { analizar, type AnalisisPregunta, type Entrega, type Lectura } from "@/dominio/analisis";

export type PreguntaAnalizada = AnalisisPregunta & {
  codigo: string; enunciado: string; materia: string; tema: string; correcta: number;
  opciones: { texto: string; n: number }[]; blancos: number;
};

const PRIMERO: Lectura[] = ["revisar", "no-separa", "muy-dificil", "muy-facil", "sirve", "pocos-datos"];

/** Solo el primer intento de cada alumno, porque al repetir una práctica ya conoce las preguntas. Sin invitados. */
const cuentan = (simulacroId: string) => and(eq(intentos.simulacroId, simulacroId), eq(intentos.numero, 1), isNotNull(intentos.entregado), eq(usuarios.invitado, false));

export async function analizarSimulacro(db: Base, simulacroId: string): Promise<{ entregas: number; preguntas: PreguntaAnalizada[] }> {
  const lista = await db
    .select({ id: preguntas.id, codigo: preguntas.codigo, enunciado: preguntas.enunciado, opciones: preguntas.opciones, correcta: preguntas.correcta, tema: temas.nombre, materia: materias.nombre })
    .from(simulacroPreguntas)
    .innerJoin(preguntas, eq(preguntas.id, simulacroPreguntas.preguntaId))
    .innerJoin(temas, eq(temas.id, preguntas.temaId))
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .where(eq(simulacroPreguntas.simulacroId, simulacroId))
    .orderBy(asc(simulacroPreguntas.orden));
  // Una fila por examen, con sus respuestas juntas: con 1.500 alumnos son 1.500 filas y no 60.000.
  const examenes = await db
    .select({ r: sql<Record<string, number>>`coalesce((select jsonb_object_agg(x.pregunta_id, x.opcion) from respuestas x where x.intento_id = ${intentos.id} and x.opcion is not null), '{}'::jsonb)` })
    .from(intentos)
    .innerJoin(usuarios, eq(usuarios.id, intentos.alumnoId))
    .where(cuentan(simulacroId));

  const clave = new Map(lista.map((p) => [p.id, p.correcta]));
  const eleccion = new Map(lista.map((p) => [p.id, new Array<number>(p.opciones.length).fill(0)]));
  const entregas: Entrega[] = examenes.map(({ r }) => {
    const bien = new Set<string>();
    for (const [id, op] of Object.entries(r)) {
      const e = eleccion.get(id);
      if (e && op < e.length) e[op]!++;
      if (clave.get(id) === op) bien.add(id);
    }
    return { aciertos: bien.size, bien };
  });
  const analisis = analizar(lista.map((p) => p.id), entregas);
  return {
    entregas: entregas.length,
    preguntas: lista
      .map((p, i) => {
        const n = eleccion.get(p.id)!;
        return { ...analisis[i]!, codigo: p.codigo, enunciado: p.enunciado, materia: p.materia, tema: p.tema, correcta: p.correcta, opciones: p.opciones.map((o, k) => ({ texto: o.texto, n: n[k]! })), blancos: entregas.length - n.reduce((a, b) => a + b, 0) };
      })
      .sort((a, b) => PRIMERO.indexOf(a.lectura) - PRIMERO.indexOf(b.lectura) || a.discriminacion - b.discriminacion),
  };
}

export type FilaResultado = { id: string; alumnoId: string; nombre: string; correctas: number; incorrectas: number; puntaje: number; tarde: boolean; inicio: Date; entregado: Date };

export async function resultadosDe(db: Base, simulacroId: string): Promise<FilaResultado[]> {
  const filas = await db
    .select({ id: intentos.id, alumnoId: usuarios.id, nombre: usuarios.nombre, correctas: intentos.correctas, incorrectas: intentos.incorrectas, puntaje: intentos.puntaje, tarde: intentos.tarde, inicio: intentos.inicio, entregado: intentos.entregado })
    .from(intentos)
    .innerJoin(usuarios, eq(usuarios.id, intentos.alumnoId))
    .where(cuentan(simulacroId));
  return filas
    .map((f) => ({ ...f, correctas: f.correctas ?? 0, incorrectas: f.incorrectas ?? 0, puntaje: f.puntaje ?? 0, entregado: f.entregado! }))
    .sort((a, b) => b.puntaje - a.puntaje || a.entregado.getTime() - a.inicio.getTime() - (b.entregado.getTime() - b.inicio.getTime()));
}
