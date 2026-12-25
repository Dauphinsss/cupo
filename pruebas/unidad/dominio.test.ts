import { describe, expect, it } from "vitest";
import { analizar, type Entrega } from "@/dominio/analisis";
import { errorDeFormula, leerCsv, revisarFilas } from "@/dominio/importacion";
import { versionDe } from "@/dominio/mezcla";
import { calificar, temasFlojos } from "@/dominio/puntaje";
import { enReloj, limiteDe, momentoDe } from "@/dominio/reloj";
import { siguienteRepaso } from "@/dominio/repaso";
import { aHtml } from "@/dominio/texto";

const p = (id: string, correcta = 0, materia = "Física", tema = "Cinemática") => ({ id, correcta, materia, tema });

describe("puntaje", () => {
  const preguntas = [p("a"), p("b", 1), p("c", 2, "Química", "Gases"), p("d", 3, "Química", "Gases")];
  it("separa correctas, incorrectas y blancos", () => {
    const r = calificar(preguntas, new Map([["a", 0], ["b", 0], ["c", null]]), { puntosCorrecta: 1, puntosIncorrecta: 0 });
    expect(r).toMatchObject({ total: 4, correctas: 1, incorrectas: 1, blancos: 2, puntaje: 1, maximo: 4 });
    expect(r.porMateria.map((m) => [m.nombre, m.correctas, m.blancos])).toEqual([["Física", 1, 0], ["Química", 0, 2]]);
  });
  it("resta por cada incorrecta y no por las vacías", () => {
    const r = calificar(preguntas, new Map([["a", 0], ["b", 1], ["c", 0]]), { puntosCorrecta: 1.25, puntosIncorrecta: 0.25 });
    expect(r.puntaje).toBe(2.25);
    expect(r.maximo).toBe(5);
  });
  it("no baja de cero", () => expect(calificar([p("a")], new Map([["a", 3]]), { puntosCorrecta: 1, puntosIncorrecta: 5 }).puntaje).toBe(0));
  it("ignora respuestas a preguntas que no son del examen", () => expect(calificar([p("a")], new Map([["x", 0]]), { puntosCorrecta: 1, puntosIncorrecta: 0 }).blancos).toBe(1));
  it("ordena los temas flojos y no juzga por una sola pregunta", () => {
    const g = (nombre: string, correctas: number, total: number) => ({ nombre, materia: "M", total, correctas, incorrectas: total - correctas, blancos: 0 });
    expect(temasFlojos([g("a", 1, 4), g("b", 0, 1), g("c", 4, 4), g("d", 1, 2)]).map((t) => t.nombre)).toEqual(["a", "d"]);
  });
});

describe("versión de cada alumno", () => {
  const lista = Array.from({ length: 40 }, (_, i) => ({ id: `${i}`, materia: i < 20 ? "A" : "B", opciones: ["w", "x", "y", "z"] }));
  it("es la misma con la misma semilla y distinta con otra", () => {
    expect(versionDe(lista, 7)).toEqual(versionDe(lista, 7));
    expect(versionDe(lista, 7).map((q) => q.id)).not.toEqual(versionDe(lista, 8).map((q) => q.id));
  });
  it("no pierde ni repite preguntas u opciones, y respeta el bloque de cada materia", () => {
    const v = versionDe(lista, 99);
    expect(new Set(v.map((q) => q.id)).size).toBe(40);
    expect(v.slice(0, 20).every((q) => q.materia === "A")).toBe(true);
    for (const q of v) expect([...q.orden].sort()).toEqual([0, 1, 2, 3]);
  });
  it("deja «Ninguno» al final, y mezcla igual en el navegador y en el servidor", () => {
    const texto = [{ materia: "A", opciones: ["1", "2", "3", "4", "Ninguno"] }];
    const objeto = [{ materia: "A", opciones: ["1", "2", "3", "4", "Ninguno"].map((t) => ({ texto: t })) }];
    for (let s = 0; s < 30; s++) { const o = versionDe(texto, s)[0]!.orden; expect(o[4]).toBe(4); expect(versionDe(objeto, s)[0]!.orden).toEqual(o); }
  });
  it("sin mezclar deja todo igual", () => expect(versionDe(lista, 5, false).map((q) => q.id)).toEqual(lista.map((q) => q.id)));
});

describe("análisis de preguntas", () => {
  // 20 alumnos: el alumno i acierta i de las 20 preguntas de relleno.
  const grupo = (cond: (i: number) => boolean): Entrega[] =>
    Array.from({ length: 20 }, (_, i) => { const bien = new Set(Array.from({ length: i }, (_, k) => `r${k}`)); if (cond(i)) bien.add("q"); return { aciertos: bien.size, bien }; });
  const de = (cond: (i: number) => boolean) => analizar(["q"], grupo(cond))[0]!;
  it("reconoce la que separa a quien sabe", () => expect(de((i) => i >= 10)).toMatchObject({ dificultad: 0.5, discriminacion: 1, mejores: 5, bajos: 0, lectura: "sirve" }));
  it("avisa cuando la aciertan más los de nota baja", () => expect(de((i) => i < 10)).toMatchObject({ discriminacion: -1, lectura: "revisar" }));
  it("detecta la que no separa", () => expect(de((i) => i % 2 === 0)).toMatchObject({ dificultad: 0.5, lectura: "no-separa" }));
  it("detecta la muy fácil", () => expect(de(() => true).lectura).toBe("muy-facil"));
  it("no opina con pocos exámenes", () => expect(analizar(["q"], grupo(() => true).slice(0, 5))[0]!.lectura).toBe("pocos-datos"));
  it("sin exámenes no divide entre cero", () => expect(analizar(["q"], [])[0]).toMatchObject({ dificultad: 0, discriminacion: 0 }));
  it("no se cuenta a sí misma en la nota", () => {
    const iguales: Entrega[] = Array.from({ length: 20 }, (_, i) => ({ aciertos: i % 2 ? 6 : 5, bien: new Set(i % 2 ? ["q"] : []) }));
    expect(Math.abs(analizar(["q"], iguales)[0]!.discriminacion)).toBeLessThan(0.5);
  });
});

describe("repaso espaciado", () => {
  const hoy = new Date("2027-01-10T12:00:00Z");
  const dias = (d: Date) => (d.getTime() - hoy.getTime()) / 86_400_000;
  it("sube a 3, 7 y 16 días, y termina", () => {
    expect([0, 1, 2].map((e) => dias(siguienteRepaso(e, true, hoy)!.toca))).toEqual([3, 7, 16]);
    expect(siguienteRepaso(3, true, hoy)).toBeNull();
  });
  it("al fallar vuelve a mañana", () => { const r = siguienteRepaso(2, false, hoy)!; expect([r.escalon, dias(r.toca)]).toEqual([0, 1]); });
});

describe("reloj", () => {
  const ini = new Date("2027-01-10T12:00:00Z");
  it("termina al cumplirse los minutos o al cerrar el simulacro", () => {
    expect(limiteDe(ini, 90, null).toISOString()).toBe("2027-01-10T13:30:00.000Z");
    expect(limiteDe(ini, 90, new Date("2027-01-10T13:00:00Z")).toISOString()).toBe("2027-01-10T13:00:00.000Z");
  });
  it("tolera 10 minutos para sincronizar", () => expect([0, 60, 599, 601].map((s) => momentoDe(new Date(ini.getTime() + s * 1000), ini))).toEqual(["a-tiempo", "tarde", "tarde", "cerrado"]));
  it("se lee como reloj", () => expect(enReloj(9_667_000)).toBe("02:41:07"));
});

describe("importación", () => {
  const cab = ["Código", "Materia", "Tema", "Enunciado", "Opción A", "Opción B", "Opción C", "Opción D", "Correcta", "Explicación"];
  const fila = (o: Partial<Record<number, string>> = {}) => ["X-1", "Física", "Calor", "¿Cuánto es $2+2$?", "4", "5", "6", "7", "A", "Se suma."].map((v, i) => o[i] ?? v);
  it("acepta cabeceras con tildes y espacios", () => { const r = revisarFilas([cab, fila()]); expect(r.error).toBeNull(); expect(r.filas[0]).toMatchObject({ fila: 2, errores: [], datos: { correcta: 0, opciones: ["4", "5", "6", "7"] } }); });
  it.each([
    [{ 3: "" }, "Falta enunciado."],
    [{ 8: "E" }, "La correcta es E, pero esa opción está vacía."],
    [{ 8: "4" }, "La correcta debe ser una letra de la A a la E, y dice «4»."],
    [{ 5: "4" }, "Hay dos opciones iguales."],
    [{ 6: "" }, "Hay una opción vacía entre otras llenas."],
    [{ 3: "Halla $x" }, "En el enunciado hay un signo $ sin cerrar."],
    [{ 9: "$\\frac{1}{$" }, "En la explicación no se entiende la fórmula"],
  ])("explica el error %j", (cambio, mensaje) => { const f = revisarFilas([cab, fila(cambio)]).filas[0]!; expect(f.datos).toBeNull(); expect(f.errores.join(" ")).toContain(mensaje); });
  it("avisa del código repetido en el archivo y en el banco", () => {
    expect(revisarFilas([cab, fila(), fila()]).filas[1]!.errores).toEqual(["El código X-1 ya existe."]);
    expect(revisarFilas([cab, fila()], new Set(["X-1"])).filas[0]!.datos).toBeNull();
  });
  it("los números de Excel salen con coma y sin colas de redondeo", () => expect(revisarFilas([cab, ["X-9", "Física", "Calor", "¿Cuánto?", 4.5, 0.1 + 0.2, 6, 7, "A", "Sí."]]).filas[0]!.datos?.opciones).toEqual(["4,5", "0,3", "6", "7"]));
  it("explica cuando Excel convirtió una fracción en fecha", () => { const f = revisarFilas([cab, ["X-9", "Física", "Calor", "¿Cuánto?", new Date("2027-02-01"), "5", "6", "7", "A", "Sí."]]).filas[0]!; expect(f.datos).toBeNull(); expect(f.errores[0]).toContain("Excel convirtió en fecha la celda de opción A"); });
  it("los códigos automáticos no chocan con los de otra importación", () => expect(revisarFilas([cab, fila({ 0: "" }), fila({ 0: "" })], new Set(["IMP-0002"])).filas.map((f) => f.datos?.codigo)).toEqual(["IMP-0003", "IMP-0004"]));
  it("dice qué columnas faltan", () => expect(revisarFilas([["materia", "tema"]]).error).toContain("enunciado, opcion_a, opcion_b, correcta, explicacion"));
  it("lee CSV de Excel en español: punto y coma y Windows-1252", () => {
    const t = leerCsv(Uint8Array.from("Código;Opción A\r\nX;año, \"no\"\r\n", (c) => c.charCodeAt(0)));
    expect(t).toEqual([["Código", "Opción A"], ["X", 'año, "no"']]);
  });
  it("lee CSV con comas, comillas y saltos de línea", () => expect(leerCsv(new TextEncoder().encode('\ufeffa,b\n"uno, dos","tres\ncuatro"\n'))).toEqual([["a", "b"], ["uno, dos", "tres\ncuatro"]]));
  it("un $ escapado no abre fórmula", () => expect(errorDeFormula("Cuesta 5 \\$")).toBeNull());
});

it("el texto que no es fórmula se escapa", () => { expect(aHtml('<img src=x onerror="a"> $x$')).toMatch(/^&lt;img src=x onerror=&quot;a&quot;&gt; <span class="katex">/); });
