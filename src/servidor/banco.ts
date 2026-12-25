import "server-only";
import { and, asc, count, eq, inArray, ne, type SQL, sql } from "drizzle-orm";
import readXlsxFile from "read-excel-file/node";
import { z } from "zod";
import type { Base } from "@/db/cliente";
import { esUuid } from "@/db/cliente";
import { imagenes, materias, preguntas, respuestas, simulacroPreguntas, simulacros, temas } from "@/db/esquema";
import { errorDeFormula, type FilaBuena, type FilaLeida, leerCsv, revisarFilas } from "@/dominio/importacion";
import { recalificar } from "./intentos";
import { Fallo, type Sesion } from "./sesion";

export type Respuesta<T = object> = ({ bien: true } & T) | { bien: false; error: string };

/** Para acciones de servidor: un error previsto vuelve como texto y uno inesperado no muestra detalles. */
export async function enAccion<T extends object>(tarea: () => Promise<T>): Promise<Respuesta<T>> {
  try {
    return { bien: true, ...(await tarea()) };
  } catch (e) {
    if (e instanceof Fallo) return { bien: false, error: e.message };
    if (e instanceof z.ZodError) return { bien: false, error: e.issues[0]?.message ?? "Revisa los datos." };
    if (typeof e === "object" && e !== null && "digest" in e) throw e;
    console.error(e);
    return { bien: false, error: "Algo falló de nuestro lado. Intenta de nuevo." };
  }
}

/* ---------- Temas ---------- */

export type TemaConteo = { id: string; nombre: string; disponibles: number };
export type MateriaConteo = { id: string; nombre: string; temas: TemaConteo[] };

export async function arbolDeTemas(db: Base): Promise<MateriaConteo[]> {
  const filas = await db
    .select({ id: temas.id, nombre: temas.nombre, materiaId: materias.id, materia: materias.nombre, disponibles: sql<number>`count(${preguntas.id}) filter (where ${preguntas.activa})`.mapWith(Number) })
    .from(temas)
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .leftJoin(preguntas, eq(preguntas.temaId, temas.id))
    .groupBy(temas.id, materias.id)
    .orderBy(asc(materias.orden), asc(materias.nombre));
  const m = new Map<string, MateriaConteo>();
  for (const f of filas) {
    if (!m.has(f.materiaId)) m.set(f.materiaId, { id: f.materiaId, nombre: f.materia, temas: [] });
    m.get(f.materiaId)!.temas.push({ id: f.id, nombre: f.nombre, disponibles: f.disponibles });
  }
  // La base ordena «Álgebra» después de la Z; aquí se ordena en español.
  for (const x of m.values()) x.temas.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return [...m.values()];
}

/** Busca o crea la materia y el tema. Compara sin distinguir mayúsculas, para no duplicar «Física» y «física». */
async function temaPorNombre(db: Base, institutoId: string, materia: string, tema: string) {
  let [m] = await db.select({ id: materias.id }).from(materias).where(sql`lower(${materias.nombre}) = lower(${materia})`);
  if (!m) {
    const [ultima] = await db.select({ n: sql<number>`coalesce(max(${materias.orden}), -1)`.mapWith(Number) }).from(materias);
    [m] = await db.insert(materias).values({ institutoId, nombre: materia, orden: ultima!.n + 1 }).returning({ id: materias.id });
  }
  let [t] = await db.select({ id: temas.id }).from(temas).where(and(eq(temas.materiaId, m!.id), sql`lower(${temas.nombre}) = lower(${tema})`));
  if (!t) [t] = await db.insert(temas).values({ institutoId, materiaId: m!.id, nombre: tema }).returning({ id: temas.id });
  return t!.id;
}

/* ---------- Lista ---------- */

export const POR_PAGINA = 20;
export type Filtro = { q?: string; materia?: string; tema?: string; archivadas?: boolean; pagina?: number };

const sinTildes = (x: SQL | typeof preguntas.enunciado | typeof preguntas.codigo) => sql`translate(lower(${x}), 'áéíóúü', 'aeiouu')`;

export async function listarPreguntas(db: Base, f: Filtro) {
  const q = f.q?.trim().slice(0, 100).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[%_\\]/g, "\\$&");
  const donde = and(
    eq(preguntas.activa, !f.archivadas),
    esUuid(f.tema) ? eq(preguntas.temaId, f.tema) : esUuid(f.materia) ? eq(temas.materiaId, f.materia) : undefined,
    q ? sql`(${sinTildes(preguntas.enunciado)} like ${`%${q}%`} or ${sinTildes(preguntas.codigo)} like ${`%${q}%`})` : undefined,
  );
  const [total] = await db.select({ n: count() }).from(preguntas).innerJoin(temas, eq(temas.id, preguntas.temaId)).where(donde);
  const paginas = Math.max(1, Math.ceil(total!.n / POR_PAGINA));
  const pagina = Math.min(Math.max(1, Math.trunc(f.pagina ?? 1) || 1), paginas);
  const filas = await db
    .select({ id: preguntas.id, codigo: preguntas.codigo, enunciado: preguntas.enunciado, activa: preguntas.activa, imagenId: preguntas.imagenId, tema: temas.nombre, materia: materias.nombre })
    .from(preguntas)
    .innerJoin(temas, eq(temas.id, preguntas.temaId))
    .innerJoin(materias, eq(materias.id, temas.materiaId))
    .where(donde)
    .orderBy(asc(materias.orden), asc(preguntas.codigo))
    .limit(POR_PAGINA)
    .offset((pagina - 1) * POR_PAGINA);
  return { filas, total: total!.n, pagina, paginas };
}

/* ---------- Una pregunta ---------- */

const texto = (que: string, max: number) =>
  z.string().trim().min(1, `Falta ${que}.`).max(max, `Es muy largo: ${que} admite hasta ${max} letras.`).superRefine((v, c) => {
    const e = errorDeFormula(v);
    if (e) c.addIssue({ code: "custom", message: `En ${que} ${e}.` });
  });

export const datosPregunta = z
  .object({
    codigo: z.string().trim().max(30, "El código admite hasta 30 letras."),
    temaId: z.uuid().nullable(),
    materiaNueva: z.string().trim().max(60, "El nombre de la materia es muy largo."),
    temaNuevo: z.string().trim().max(80, "El nombre del tema es muy largo."),
    enunciado: texto("el enunciado", 4000),
    imagenId: z.uuid().nullable(),
    opciones: z.array(z.string()).min(2, "Hacen falta al menos 2 opciones.").max(5, "Son 5 opciones como máximo."),
    correcta: z.number().int().min(0),
    explicacion: texto("la explicación", 4000),
  })
  .superRefine((d, c) => {
    const mal = (message: string) => c.addIssue({ code: "custom", message });
    if (!d.temaId && (!d.materiaNueva || !d.temaNuevo)) mal("Elige un tema, o escribe la materia y el tema nuevos.");
    const o = d.opciones.map((x) => x.trim());
    o.forEach((x, i) => {
      const e = x ? errorDeFormula(x) : "no hay texto";
      if (e) mal(`En la opción ${"ABCDE"[i]} ${e}.`);
    });
    if (new Set(o.filter(Boolean)).size !== o.filter(Boolean).length) mal("Hay dos opciones iguales.");
    if (d.correcta >= o.length) mal("Marca cuál es la opción correcta.");
  });
export type DatosPregunta = z.infer<typeof datosPregunta>;

export async function verPregunta(db: Base, id: string) {
  const [p] = await db.select().from(preguntas).where(eq(preguntas.id, id));
  if (!p) return null;
  const [usos] = await db.select({ n: count() }).from(simulacroPreguntas).where(eq(simulacroPreguntas.preguntaId, id));
  const [resp] = await db.select({ n: count() }).from(respuestas).where(eq(respuestas.preguntaId, id));
  return { ...p, usos: usos!.n, respuestas: resp!.n };
}

/** Pone en fila a quienes agregan preguntas al mismo instituto: si no, dos a la vez recibirían el mismo código. Se suelta al terminar la transacción. */
const enFila = (db: Base, institutoId: string) => db.execute(sql`select pg_advisory_xact_lock(hashtextextended(${institutoId}, 1))`);

async function siguienteCodigo(db: Base) {
  const [r] = await db.select({ n: sql<number>`coalesce(max(substring(${preguntas.codigo} from '^P-(\\d+)$')::int), 0)`.mapWith(Number) }).from(preguntas);
  return `P-${String(r!.n + 1).padStart(4, "0")}`;
}

export async function guardarPregunta(db: Base, s: Sesion, id: string | null, d: DatosPregunta) {
  const opciones = d.opciones.map((o) => ({ texto: o.trim() }));
  const antes = id ? await verPregunta(db, id) : null;
  if (id && !antes) throw new Fallo(404, "Esta pregunta ya no existe.");
  if (antes?.respuestas && antes.opciones.length !== opciones.length)
    throw new Fallo(409, "Ya hay alumnos que respondieron esta pregunta, así que no se pueden agregar ni quitar opciones. Archívala y crea otra.");
  if (d.temaId && !(await db.select({ id: temas.id }).from(temas).where(eq(temas.id, d.temaId))).length) throw new Fallo(404, "Ese tema ya no existe.");
  if (d.imagenId && !(await db.select({ id: imagenes.id }).from(imagenes).where(eq(imagenes.id, d.imagenId))).length) throw new Fallo(404, "La imagen no se guardó. Vuelve a subirla.");

  if (!id || !d.temaId) await enFila(db, s.institutoId);
  const codigo = d.codigo || antes?.codigo || (await siguienteCodigo(db));
  const [repetido] = await db.select({ id: preguntas.id }).from(preguntas).where(and(eq(preguntas.codigo, codigo), id ? ne(preguntas.id, id) : undefined));
  if (repetido) throw new Fallo(409, `El código ${codigo} ya lo usa otra pregunta.`);

  const temaId = d.temaId ?? (await temaPorNombre(db, s.institutoId, d.materiaNueva, d.temaNuevo));
  const valores = { codigo, temaId, enunciado: d.enunciado, imagenId: d.imagenId, opciones, correcta: d.correcta, explicacion: d.explicacion };
  if (!id) {
    const [n] = await db.insert(preguntas).values({ institutoId: s.institutoId, ...valores }).returning({ id: preguntas.id });
    return n!.id;
  }
  await db.update(preguntas).set(valores).where(eq(preguntas.id, id));
  await renovarSimulacros(db, id);
  if (antes!.correcta !== d.correcta) await recalificar(db, id);
  if (antes!.imagenId && antes!.imagenId !== d.imagenId) await borrarImagenSuelta(db, antes!.imagenId);
  return id;
}

/** Al subir la versión, las copias en memoria y en los navegadores se vuelven a pedir. */
const renovarSimulacros = (db: Base, preguntaId: string) =>
  db
    .update(simulacros)
    .set({ version: sql`${simulacros.version} + 1` })
    .where(inArray(simulacros.id, db.select({ id: simulacroPreguntas.simulacroId }).from(simulacroPreguntas).where(eq(simulacroPreguntas.preguntaId, preguntaId))));

export async function archivarPregunta(db: Base, id: string, activa: boolean) {
  const r = await db.update(preguntas).set({ activa }).where(eq(preguntas.id, id)).returning({ id: preguntas.id });
  if (!r.length) throw new Fallo(404, "Esta pregunta ya no existe.");
}

export async function borrarPregunta(db: Base, id: string) {
  const p = await verPregunta(db, id);
  if (!p) throw new Fallo(404, "Esta pregunta ya no existe.");
  if (p.usos || p.respuestas) throw new Fallo(409, "Esta pregunta ya se usó en un simulacro. Se puede archivar, pero no borrar.");
  await db.delete(preguntas).where(eq(preguntas.id, id));
  if (p.imagenId) await borrarImagenSuelta(db, p.imagenId);
}

/* ---------- Imágenes ---------- */

export const PESO_MAXIMO = 2 * 1024 * 1024;

/** Se mira cómo empieza el archivo. La extensión y el tipo que dice el navegador se pueden inventar. */
export function tipoDeImagen(b: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  const empieza = (firma: number[], desde = 0) => firma.every((x, i) => b[desde + i] === x);
  if (empieza([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (empieza([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (empieza([0x52, 0x49, 0x46, 0x46]) && empieza([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}

export async function guardarImagen(db: Base, s: Sesion, bytes: Uint8Array) {
  if (bytes.length > PESO_MAXIMO) throw new Fallo(413, "La imagen pesa más de 2 MB.");
  const tipo = tipoDeImagen(bytes);
  if (!tipo) throw new Fallo(415, "Ese archivo no es una imagen. Prueba con una foto JPG o PNG.");
  const [i] = await db.insert(imagenes).values({ institutoId: s.institutoId, tipo, bytes: Buffer.from(bytes) }).returning({ id: imagenes.id });
  return i!.id;
}

const borrarImagenSuelta = (db: Base, id: string) =>
  db.delete(imagenes).where(and(eq(imagenes.id, id), sql`not exists (select 1 from ${preguntas} where ${preguntas.imagenId} = ${id})`));

/* ---------- Importación ---------- */

export const PESO_ARCHIVO = 5 * 1024 * 1024;

export async function leerTabla(nombre: string, bytes: Uint8Array): Promise<unknown[][]> {
  if (bytes.length > PESO_ARCHIVO) throw new Fallo(413, "El archivo pesa más de 5 MB.");
  const esZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (/\.xls$/i.test(nombre) || (bytes[0] === 0xd0 && bytes[1] === 0xcf)) throw new Fallo(415, "Es un Excel antiguo (.xls). Guárdalo como .xlsx y vuelve a subirlo.");
  if (!esZip && !/\.(csv|txt)$/i.test(nombre)) throw new Fallo(415, "Ese archivo no es de Excel. Ábrelo en Excel, guárdalo y sube ese.");
  try {
    if (!esZip) return leerCsv(bytes);
    const hojas = await readXlsxFile(Buffer.from(bytes));
    return (hojas[0]?.data ?? []) as unknown[][];
  } catch {
    throw new Fallo(422, "No se pudo leer el archivo. Ábrelo en Excel, guárdalo otra vez y súbelo.");
  }
}

export type Previa = { filas: FilaLeida[]; error: string | null; materiasNuevas: string[]; temasNuevos: string[] };

export async function previsualizar(db: Base, tabla: unknown[][]): Promise<Previa> {
  const usados = new Set((await db.select({ c: preguntas.codigo }).from(preguntas)).map((x) => x.c));
  const lectura = revisarFilas(tabla, usados);
  const buenas = lectura.filas.flatMap((f) => (f.datos ? [f.datos] : []));
  const arbol = await arbolDeTemas(db);
  // Una materia sin temas no sale en el árbol, pero ya existe.
  const mats = new Set((await db.select({ n: materias.nombre }).from(materias)).map((x) => x.n.toLowerCase()));
  const tems = new Set(arbol.flatMap((m) => m.temas.map((t) => `${m.nombre}/${t.nombre}`.toLowerCase())));
  const unicos = (l: string[]) => [...new Map(l.map((x) => [x.toLowerCase(), x])).values()];
  return {
    ...lectura,
    materiasNuevas: unicos(buenas.map((b) => b.materia)).filter((m) => !mats.has(m.toLowerCase())),
    temasNuevos: unicos(buenas.map((b) => `${b.materia}/${b.tema}`)).filter((t) => !tems.has(t.toLowerCase())).map((t) => t.replace("/", ": ")),
  };
}

export async function importar(db: Base, s: Sesion, tabla: unknown[][]) {
  await enFila(db, s.institutoId);
  const previa = await previsualizar(db, tabla);
  if (previa.error) throw new Fallo(422, previa.error);
  const buenas = previa.filas.flatMap((f) => (f.datos ? [f.datos] : []));
  if (!buenas.length) throw new Fallo(422, "Ninguna fila está lista para importar.");
  const ids = new Map<string, string>();
  const temaDe = async (f: FilaBuena) => {
    const k = `${f.materia}/${f.tema}`.toLowerCase();
    if (!ids.has(k)) ids.set(k, await temaPorNombre(db, s.institutoId, f.materia, f.tema));
    return ids.get(k)!;
  };
  const filas = [];
  for (const f of buenas)
    filas.push({ institutoId: s.institutoId, temaId: await temaDe(f), codigo: f.codigo, enunciado: f.enunciado, opciones: f.opciones.map((t) => ({ texto: t })), correcta: f.correcta, explicacion: f.explicacion });
  for (let i = 0; i < filas.length; i += 500) await db.insert(preguntas).values(filas.slice(i, i + 500));
  return { importadas: filas.length, conErrores: previa.filas.length - filas.length };
}
