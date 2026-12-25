import { eq } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { preguntasListas } from "../../contenido";
import { formatos } from "../../contenido/umss";
import { apodoAlAzar } from "../dominio/apodos";
import { azar } from "../dominio/mezcla";
import { calificar } from "../dominio/puntaje";
import { cifrarClave } from "../servidor/claves";
import * as e from "./esquema";

const NOMBRES = ["Abril", "Adrián", "Aylén", "Bruno", "Camila", "Carlos", "Daniela", "Diego", "Elena", "Emilio", "Fabiola", "Gabriel", "Inés", "Iván", "Jimena", "Joaquín", "Julieta", "Kevin", "Lucía", "Marcelo", "Micaela", "Nicolás", "Noelia", "Óscar", "Paola", "Rodrigo", "Sara", "Tomás", "Valeria", "Wara"];
const APELLIDOS = ["Alcócer", "Balderrama", "Camacho", "Delgadillo", "Escóbar", "Flores", "Guzmán", "Heredia", "Iriarte", "Jaldín", "Ledezma", "Mamani", "Nogales", "Orellana", "Peredo", "Quiroga", "Rojas", "Soliz", "Terrazas", "Ustáriz", "Vargas", "Zurita"];

const HORA = 3_600_000;
const DIA = 24 * HORA;
type Base = NodePgDatabase<typeof e>;

export async function sembrar(db: Base, clave: string) {
  const hash = await cifrarClave(clave);
  await db.transaction(async (tx) => {
    await instituto(tx as unknown as Base, { slug: "jacaranda", nombre: "Instituto Jacarandá", color: "#5b3fc4" }, hash, 46, 11);
    await instituto(tx as unknown as Base, { slug: "ceibo", nombre: "Academia Ceibo", color: "#b8252f" }, hash, 14, 29);
  });
}

async function instituto(db: Base, datos: { slug: string; nombre: string; color: string }, hash: string, cuantos: number, semilla: number) {
  const r = azar(semilla);
  const [ins] = await db.insert(e.institutos).values(datos).returning();
  const institutoId = ins!.id;

  const nombresMateria = [...new Set(preguntasListas.map((p) => p.materia))];
  const mats = await db.insert(e.materias).values(nombresMateria.map((nombre, orden) => ({ institutoId, nombre, orden }))).returning();
  const pares = [...new Map(preguntasListas.map((p) => [`${p.materia}/${p.tema}`, p])).values()];
  const tms = await db.insert(e.temas).values(pares.map((p) => ({ institutoId, nombre: p.tema, materiaId: mats.find((m) => m.nombre === p.materia)!.id }))).returning();
  const temaDe = (materia: string, tema: string) => tms.find((t) => t.nombre === tema && t.materiaId === mats.find((m) => m.nombre === materia)!.id)!;

  const filas = [];
  for (const p of preguntasListas) {
    let imagenId: string | null = null;
    if (p.figura) imagenId = (await db.insert(e.imagenes).values({ institutoId, tipo: "image/svg+xml", bytes: Buffer.from(p.figura) }).returning())[0]!.id;
    filas.push({ institutoId, temaId: temaDe(p.materia, p.tema).id, codigo: p.codigo, enunciado: p.enunciado, imagenId, opciones: p.opciones, correcta: p.correcta, explicacion: p.explicacion });
  }
  const pregs = await db.insert(e.preguntas).values(filas).returning();

  const facs = await db.insert(e.facultades).values(formatos.map((f) => ({
    institutoId, nombre: f.nombre, minutos: f.minutos, puntosCorrecta: 1, puntosIncorrecta: 0, notaMinima: f.notaMinima, cupos: f.cupos, oficial: f.oficial,
    plan: Object.entries(f.plan).flatMap(([m, ts]) => Object.entries(ts).map(([tema, cantidad]) => ({ temaId: temaDe(m, tema).id, cantidad }))),
  }))).returning();
  const facultad = (nombre: string) => facs.find((f) => f.nombre === nombre)!;

  const sortear = (plan: e.Plan) => plan.flatMap(({ temaId, cantidad }) => {
    const l = pregs.filter((p) => p.temaId === temaId);
    const s = [];
    while (s.length < cantidad && l.length) s.push(l.splice(Math.floor(r() * l.length), 1)[0]!);
    return s;
  });
  const crear = async (f: (typeof facs)[number], titulo: string, modo: "practica" | "programado", abre: number, cierra: number | null, claveAlCerrar = true, corta = false) => {
    const [s] = await db.insert(e.simulacros).values({ institutoId, facultadId: f.id, titulo, modo, abre: new Date(abre), cierra: cierra ? new Date(cierra) : null, minutos: corta ? 15 : f.minutos, puntosCorrecta: f.puntosCorrecta, puntosIncorrecta: f.puntosIncorrecta, notaMinima: f.notaMinima, claveAlCerrar }).returning();
    // La corta lleva una pregunta por tema, hasta diez, repartidas entre las materias.
    const salto = Math.max(1, f.plan.length / 10);
    const ps = sortear(corta ? f.plan.filter((_, i) => Math.floor(i / salto) !== Math.floor((i - 1) / salto)).slice(0, 10).map((p) => ({ ...p, cantidad: 1 })) : f.plan);
    await db.insert(e.simulacroPreguntas).values(ps.map((p, orden) => ({ institutoId, simulacroId: s!.id, preguntaId: p.id, orden })));
    return { ...s!, preguntas: ps };
  };

  const hoy = Date.now();
  const enPunto = (dias: number, h: number) => { const d = new Date(hoy + dias * DIA); d.setUTCHours(h + 4, 0, 0, 0); return d.getTime(); };
  for (const f of facs) {
    await crear(f, `Práctica corta de ${f.nombre}`, "practica", hoy - 41 * DIA, null, true, true);
    await crear(f, `Práctica completa de ${f.nombre}`, "practica", hoy - 40 * DIA, null);
  }
  const pasados = [
    await crear(facultad("Ciencias y Tecnología"), "Primer simulacro de Tecnología", "programado", enPunto(-21, 8), enPunto(-21, 12)),
    await crear(facultad("Medicina"), "Primer simulacro de Medicina", "programado", enPunto(-14, 8), enPunto(-14, 12)),
    await crear(facultad("Ciencias y Tecnología"), "Segundo simulacro de Tecnología", "programado", enPunto(-7, 8), enPunto(-7, 12)),
  ];
  await crear(facultad("Ciencias y Tecnología"), "Simulacro general abierto", "programado", hoy - HORA, hoy + 30 * DIA, false);
  await crear(facultad("Medicina"), "Segundo simulacro de Medicina", "programado", enPunto(7, 8), enPunto(7, 12));

  const usados = new Set<string>();
  const nombre = () => { for (;;) { const n = `${NOMBRES[Math.floor(r() * NOMBRES.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`; if (!usados.has(n)) { usados.add(n); return n; } } };
  const apodos = new Set<string>();
  const apodo = () => { for (;;) { const a = apodoAlAzar(r); if (!apodos.has(a)) { apodos.add(a); return a; } } };
  await db.insert(e.usuarios).values({ institutoId, rol: "docente", usuario: "docente", nombre: "Docente de prueba", apodo: "Docente", clave: hash });
  const alumnos = await db.insert(e.usuarios).values(
    Array.from({ length: cuantos }, (_, i) => ({ institutoId, rol: "alumno" as const, usuario: i === 0 ? "alumno" : `alumno${i + 1}`, nombre: nombre(), apodo: apodo(), clave: hash })),
  ).returning();

  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const nivel = alumnos.map((_, i) => ({ base: i === 0 ? 0.15 : normal() * 0.95, materia: Object.fromEntries(nombresMateria.map((m) => [m, normal() * 0.55])) }));
  const materiaDe = new Map(tms.map((t) => [t.id, mats.find((m) => m.id === t.materiaId)!.nombre]));

  for (const [k, s] of pasados.entries()) {
    // Cada pregunta tiene su dificultad. Dos salen malas a propósito, para que el análisis tenga algo que encontrar.
    const rasgo = s.preguntas.map((_, i) => ({ b: normal() * 0.9 - 0.2, a: i === 6 ? 0 : i === 17 ? -1.1 : 1.1 + r() * 0.8 }));
    for (const [j, al] of alumnos.entries()) {
      if (j > 0 && r() < 0.12) continue;
      const inicio = new Date(s.abre.getTime() + r() * 40_000);
      const resp = s.preguntas.map((p, i) => {
        const n = nivel[j]!.base + nivel[j]!.materia[materiaDe.get(p.temaId)!]! + k * 0.18;
        const { a, b } = rasgo[i]!;
        const bien = r() < 0.16 + 0.84 / (1 + Math.exp(-a * (n - b)));
        const blanco = !bien && r() < 0.14;
        const otra = (p.correcta + 1 + Math.floor(r() * (p.opciones.length - 1))) % p.opciones.length;
        return { preguntaId: p.id, opcion: blanco ? null : bien ? p.correcta : otra, marcada: r() < 0.08, tiempoMs: Math.round(1000 * Math.exp(4.2 + b * 0.25 + normal() * 0.45)), secuencia: i + 1 };
      });
      const res = calificar(s.preguntas.map((p) => ({ id: p.id, correcta: p.correcta, materia: materiaDe.get(p.temaId)!, tema: p.temaId })), new Map(resp.map((x) => [x.preguntaId, x.opcion])), s);
      const gastado = Math.min(s.minutos * 60_000, resp.reduce((n, x) => n + x.tiempoMs, 0) + 60_000);
      const entregado = new Date(inicio.getTime() + gastado);
      const [it] = await db.insert(e.intentos).values({
        institutoId, simulacroId: s.id, alumnoId: al.id, semilla: Math.floor(r() * 2 ** 31), inicio, limite: new Date(inicio.getTime() + s.minutos * 60_000), visto: entregado, entregado,
        respondidas: resp.filter((x) => x.opcion !== null).length, correctas: res.correctas, incorrectas: res.incorrectas, puntaje: res.puntaje,
      }).returning();
      await db.insert(e.respuestas).values(resp.map((x) => ({ ...x, institutoId, intentoId: it!.id })));
      if (j === 0) {
        const malas = resp.filter((x, i) => x.opcion !== s.preguntas[i]!.correcta);
        await db.insert(e.repasos).values(malas.map((x, i) => ({ institutoId, alumnoId: al.id, preguntaId: x.preguntaId, escalon: i % 3, toca: new Date(hoy + (i % 4 === 3 ? 2 : -0.2) * DIA) }))).onConflictDoNothing();
      }
    }
  }
}

export const hayDatos = async (db: Base) => (await db.select({ id: e.institutos.id }).from(e.institutos).where(eq(e.institutos.slug, "jacaranda")).limit(1)).length > 0;
