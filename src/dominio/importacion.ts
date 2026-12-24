import { parse } from "csv-parse/sync";
import katex from "katex";

export const COLUMNAS = ["codigo", "materia", "tema", "enunciado", "opcion_a", "opcion_b", "opcion_c", "opcion_d", "opcion_e", "correcta", "explicacion"] as const;
type Columna = (typeof COLUMNAS)[number];
const OBLIGATORIAS: Columna[] = ["materia", "tema", "enunciado", "opcion_a", "opcion_b", "correcta", "explicacion"];

export type FilaBuena = { codigo: string; materia: string; tema: string; enunciado: string; opciones: string[]; correcta: number; explicacion: string };
export type FilaLeida = { fila: number; datos: FilaBuena | null; resumen: string; errores: string[] };
export type Lectura = { filas: FilaLeida[]; error: string | null };

const llamar = (c: Columna) => c.replace(/^opcion_(.)$/, (_, l: string) => `opción ${l.toUpperCase()}`).replace("codigo", "código").replace("explicacion", "explicación");
const plano = (s: string) => s.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "_");

/** Los números de Excel llegan como 4.5, y aquí se escriben con coma. `toPrecision` quita colas como 0.30000000000000004. */
const enTexto = (c: unknown) => (typeof c === "number" ? String(Number(c.toPrecision(15))).replace(".", ",") : c instanceof Date ? "(fecha)" : String(c ?? "")).trim();

/** Excel en español suele guardar CSV con punto y coma y en Windows-1252. */
export function leerCsv(bytes: Uint8Array): string[][] {
  let texto: string;
  try {
    texto = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    texto = new TextDecoder("windows-1252").decode(bytes);
  }
  const primera = texto.split(/\r?\n/, 1)[0] ?? "";
  const separador = [";", ",", "\t"].sort((a, b) => primera.split(b).length - primera.split(a).length)[0]!;
  return parse(texto, { delimiter: separador, bom: true, relax_column_count: true, relax_quotes: true, skip_empty_lines: true }) as string[][];
}

/** Revisa cada `$…$` con KaTeX. Devuelve el primer error o `null`. */
export function errorDeFormula(texto: string): string | null {
  const partes = texto.split(/(?<!\\)\$/);
  if (partes.length % 2 === 0) return "hay un signo $ sin cerrar";
  for (let i = 1; i < partes.length; i += 2) {
    try {
      katex.renderToString(partes[i]!, { throwOnError: true, strict: "ignore" });
    } catch {
      return `no se entiende la fórmula $${partes[i]}$`;
    }
  }
  return null;
}

export function revisarFilas(tabla: readonly (readonly unknown[])[], codigosUsados: ReadonlySet<string> = new Set()): Lectura {
  const [cabecera, ...resto] = tabla;
  if (!cabecera) return { filas: [], error: "El archivo está vacío." };
  const columnas = cabecera.map((c) => plano(String(c ?? "")));
  const faltan = OBLIGATORIAS.filter((c) => !columnas.includes(c));
  if (faltan.length) return { filas: [], error: `Faltan estas columnas: ${faltan.join(", ")}.` };
  if (resto.length > 2000) return { filas: [], error: "El archivo tiene más de 2.000 filas. Divídelo en partes." };

  const vistos = new Set(codigosUsados);
  const filas: FilaLeida[] = [];
  resto.forEach((celdas, i) => {
    if (celdas.every((c) => String(c ?? "").trim() === "")) return;
    const cruda = (c: Columna) => celdas[columnas.indexOf(c)];
    const v = (c: Columna) => enTexto(cruda(c));
    const errores: string[] = [];
    for (const c of COLUMNAS) if (cruda(c) instanceof Date) errores.push(`Excel convirtió en fecha la celda de ${llamar(c)}. Dale formato de texto y escríbela otra vez.`);
    for (const c of OBLIGATORIAS) if (!v(c)) errores.push(`Falta ${llamar(c)}.`);

    const todas = (["opcion_a", "opcion_b", "opcion_c", "opcion_d", "opcion_e"] as const).map(v);
    const ultima = todas.findLastIndex((o) => o !== "");
    const opciones = todas.slice(0, ultima + 1);
    if (opciones.slice(2).some((o) => o === "")) errores.push("Hay una opción vacía entre otras llenas.");
    const llenas = opciones.filter(Boolean);
    if (new Set(llenas).size !== llenas.length) errores.push("Hay dos opciones iguales.");

    const letra = v("correcta").toUpperCase();
    const correcta = "ABCDE".indexOf(letra);
    if (letra && (letra.length !== 1 || correcta < 0)) errores.push(`La correcta debe ser una letra de la A a la E, y dice «${v("correcta")}».`);
    else if (letra && correcta >= opciones.length) errores.push(`La correcta es ${letra}, pero esa opción está vacía.`);

    for (const [nombre, texto] of [["el enunciado", v("enunciado")], ["la explicación", v("explicacion")], ...opciones.map((o, k) => [`la opción ${"ABCDE"[k]}`, o])] as [string, string][]) {
      const e = errorDeFormula(texto);
      if (e) errores.push(`En ${nombre} ${e}.`);
    }

    // Sin código se pone uno solo, saltando los que dejó otra importación.
    let codigo = v("codigo");
    for (let n = i + 2; !codigo; n++) if (!vistos.has(`IMP-${String(n).padStart(4, "0")}`)) codigo = `IMP-${String(n).padStart(4, "0")}`;
    if (vistos.has(codigo)) errores.push(`El código ${codigo} ya existe.`);
    vistos.add(codigo);

    filas.push({
      fila: i + 2,
      resumen: v("enunciado").slice(0, 140),
      errores,
      datos: errores.length ? null : { codigo, materia: v("materia"), tema: v("tema"), enunciado: v("enunciado"), opciones, correcta, explicacion: v("explicacion") },
    });
  });
  return filas.length ? { filas, error: null } : { filas, error: "El archivo no tiene preguntas." };
}
