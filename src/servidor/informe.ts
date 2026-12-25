import "server-only";
import path from "node:path";
import PDFDocument from "pdfkit";
import { fechaCorta, numero, plural, textoSobre } from "@/dominio/formato";
import type { Ficha } from "./alumnos";

const GRAFITO = "#1b2422", SUAVE = "#4c5c56", TINTA = "#0b7a55", TINTA_SUAVE = "#9ad3b4", ERROR = "#d3223a", LINEA = "#dbe8df", PAPEL = "#f3fbf4";
const fuente = (paquete: string, archivo: string) => path.join(process.cwd(), "node_modules", "@fontsource", paquete, "files", archivo);

const A4 = { w: 595.28, h: 841.89 };
const M = 46;
const ANCHO = A4.w - M * 2;

/** Una hoja para el alumno o su familia: cómo va, en qué materia y qué conviene repasar. */
export async function informePdf(f: Ficha, instituto: { nombre: string; color: string }, hoy = new Date()): Promise<Buffer> {
  const total = f.materias.reduce((n, m) => n + m.total, 0);
  const correctas = f.materias.reduce((n, m) => n + m.correctas, 0);
  const porcentaje = total ? Math.round((correctas / total) * 100) : 0;

  const d = new PDFDocument({
    size: "A4", margin: 0, lang: "es-BO", font: fuente("special-gothic", "special-gothic-latin-400-normal.woff"),
    info: { Title: `Informe de ${f.alumno.nombre}`, Author: instituto.nombre, Creator: "Cupo", CreationDate: hoy },
  });
  const partes: Buffer[] = [];
  const listo = new Promise<Buffer>((bien, mal) => { d.on("data", (b: Buffer) => partes.push(b)); d.on("end", () => bien(Buffer.concat(partes))); d.on("error", mal); });
  d.registerFont("titular", fuente("outfit", "outfit-latin-600-normal.woff"));
  d.registerFont("fuerte", fuente("special-gothic", "special-gothic-latin-700-normal.woff"));
  d.registerFont("texto", fuente("special-gothic", "special-gothic-latin-400-normal.woff"));
  const t = (s: string, x: number, y: number, o: { f?: string; t?: number; c?: string; w?: number; a?: "left" | "right" | "center"; e?: number } = {}) => {
    d.font(o.f ?? "texto").fontSize(o.t ?? 10.5).fillColor(o.c ?? GRAFITO).text(s, x, y, { width: o.w ?? ANCHO, align: o.a ?? "left", characterSpacing: o.e ?? 0, lineBreak: true });
    return d.y;
  };
  /** Achica el texto hasta que entre en una línea: hay nombres largos. */
  const justo = (s: string, cual: string, tam: number, w: number) => { d.font(cual); while (tam > 9 && d.fontSize(tam).widthOfString(s) > w) tam -= 0.5; return tam; };

  // Cabecera con el color del instituto.
  const sobre = textoSobre(instituto.color);
  d.rect(0, 0, A4.w, 128).fill(instituto.color);
  d.circle(M + 9, 41, 9).fill(sobre);
  t(instituto.nombre, M + 27, 31, { f: "titular", t: justo(instituto.nombre, "titular", 17, 330), c: sobre, w: 340 });
  t(fechaCorta(hoy), A4.w - M - 140, 35, { c: sobre, w: 140, a: "right" });
  t(f.alumno.nombre, M, 73, { f: "titular", t: justo(f.alumno.nombre, "titular", 31, ANCHO), c: sobre, e: -0.7 });

  // Resumen.
  let y = 158;
  const cifra = `${porcentaje} %`;
  t(cifra, M, y, { f: "titular", t: 58, e: -2, w: 200 });
  const desde = M + d.font("titular").fontSize(58).widthOfString(cifra, { characterSpacing: -2 }) + 20;
  t(`${numero(correctas)} de ${numero(total)} correctas`, desde, y + 17, { f: "fuerte", t: 15, w: A4.w - M - desde });
  t(`Suma de ${plural(f.intentos.length, "simulacro entregado", "simulacros entregados")}.`, desde, y + 38, { t: 11.5, c: SUAVE, w: A4.w - M - desde });

  // Materias: un círculo por pregunta.
  y = 250;
  t("Por materia", M, y, { f: "titular", t: 17, e: -0.3 });
  const clave: [string, "c" | "x" | "-"][] = [["Correcta", "c"], ["Incorrecta", "x"], ["En blanco", "-"]];
  const circulo = (cx: number, cy: number, r: number, tipo: "c" | "x" | "-") => {
    if (tipo === "c") d.circle(cx, cy, r).fill(TINTA);
    else if (tipo === "-") d.circle(cx, cy, r - 0.7).lineWidth(1.4).stroke(TINTA_SUAVE);
    else {
      d.circle(cx, cy, r).fill(ERROR);
      const k = r * 0.71;
      d.moveTo(cx - k, cy + k).lineTo(cx + k, cy - k).lineWidth(r * 0.42).stroke("#fff");
    }
  };
  let lx = A4.w - M - 214;
  for (const [nombre, tipo] of clave) { circulo(lx + 4, y + 11, 4, tipo); t(nombre, lx + 13, y + 5, { t: 10, c: SUAVE, w: 70 }); lx += nombre.length * 5.1 + 26; }
  y += 32;
  const mayor = Math.max(1, ...f.materias.map((m) => m.total));
  const cada = Math.max(1, Math.ceil(mayor / 60));
  const porFila = 30;
  const colNombre = 112, colNota = 74;
  const paso = Math.min(11.4, (ANCHO - colNombre - colNota) / porFila);
  for (const m of f.materias) {
    const tipos = (["c", "x", "-"] as const).flatMap((k) => Array<typeof k>(Math.round({ c: m.correctas, x: m.incorrectas, "-": m.blancos }[k] / cada)).fill(k));
    const filas = Math.max(1, Math.ceil(tipos.length / porFila));
    t(m.nombre, M, y - 1, { f: "fuerte", t: 11.5, w: colNombre - 6 });
    tipos.forEach((k, i) => circulo(M + colNombre + ((i % porFila) + 0.5) * paso, y + 5.5 + Math.floor(i / porFila) * paso, paso * 0.4, k));
    t(`${m.correctas} de ${m.total}`, A4.w - M - colNota, y - 1, { t: 11.5, w: colNota, a: "right" });
    y += filas * paso + 11;
  }
  if (cada > 1) { t(`Cada círculo resume ${cada} preguntas.`, M, y - 2, { t: 9.5, c: SUAVE }); y += 13; }

  // Evolución: los últimos diez.
  y += 12;
  const ultimos = f.intentos.slice(-10);
  t("Cómo fue cambiando", M, y, { f: "titular", t: 17, e: -0.3 });
  t("Porcentaje de correctas en cada simulacro", A4.w - M - 260, y + 5, { t: 10, c: SUAVE, w: 260, a: "right" });
  y += 36;
  const g = { x: M + 32, y, w: ANCHO - 44, h: 96 };
  const Y = (v: number) => g.y + ((100 - v) / 100) * g.h;
  const X = (i: number) => (ultimos.length === 1 ? g.x + g.w / 2 : g.x + 22 + (i / (ultimos.length - 1)) * (g.w - 44));
  for (const v of [0, 50, 100]) { d.moveTo(g.x, Y(v)).lineTo(g.x + g.w, Y(v)).lineWidth(v ? 0.7 : 1.2).stroke(v ? LINEA : "#9db5a9"); t(`${v} %`, M - 6, Y(v) - 5, { t: 9, c: SUAVE, w: 31, a: "right" }); }
  const pts = ultimos.map((i, k) => ({ x: X(k), v: Math.round((i.correctas / i.total) * 100), i }));
  if (pts.length > 1) { pts.forEach((p, k) => (k ? d.lineTo(p.x, Y(p.v)) : d.moveTo(p.x, Y(p.v)))); d.lineWidth(2).lineJoin("round").stroke(TINTA); }
  for (const p of pts) {
    d.circle(p.x, Y(p.v), 5).fillAndStroke(TINTA, "#fff");
    t(`${p.v}`, p.x - 20, Y(p.v) + (p.v > 88 ? 9 : -20), { f: "fuerte", t: 10.5, w: 40, a: "center" });
    t(fechaCorta(p.i.inicio).replace(/ de /g, " ").replace(/ \d{4}$/, ""), p.x - 28, g.y + g.h + 6, { t: 9, c: SUAVE, w: 56, a: "center" });
  }
  y = g.y + g.h + 38;

  // Temas flojos.
  t("Qué conviene reforzar", M, y, { f: "titular", t: 17, e: -0.3 });
  y += 28;
  if (!f.flojos.length) t("Ningún tema baja del 70 %. Conviene seguir practicando para mantenerlo.", M, y, { t: 11.5 });
  for (const x of f.flojos) {
    if (y > A4.h - 86) break;
    d.roundedRect(M, y, ANCHO, 27, 7).fill(PAPEL);
    t(x.nombre, M + 12, y + 8, { f: "fuerte", t: 11.5, w: 190 });
    t(x.materia, M + 204, y + 8.5, { t: 10.5, c: SUAVE, w: 90 });
    d.roundedRect(M + 300, y + 9.5, 108, 8, 4).fill(LINEA);
    if (x.porcentaje) d.roundedRect(M + 300, y + 9.5, Math.max(8, 1.08 * x.porcentaje), 8, 4).fill(x.porcentaje < 50 ? ERROR : TINTA);
    t(`${x.correctas} de ${x.total}`, A4.w - M - 86, y + 8, { f: "fuerte", t: 11.5, w: 74, a: "right" });
    y += 32;
  }
  t("Se cuentan los temas con dos o más preguntas y menos del 70 % de correctas. Es un informe de práctica del instituto: no es una nota oficial ni asegura un resultado en el examen de ingreso.", M, A4.h - 44, { t: 8.5, c: SUAVE });
  d.end();
  return listo;
}
