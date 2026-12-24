import writeXlsxFile, { type Row } from "write-excel-file/node";
import { COLUMNAS } from "@/dominio/importacion";
import { conSesion, responder } from "@/servidor/sesion";

const EJEMPLOS: Record<(typeof COLUMNAS)[number], string>[] = [
  { codigo: "EJ-001", materia: "Matemáticas", tema: "Álgebra", enunciado: "Si $2x + 6 = 20$, ¿cuánto vale $x$?", opcion_a: "7", opcion_b: "13", opcion_c: "10", opcion_d: "8", opcion_e: "", correcta: "A", explicacion: "$2x = 14$, entonces $x = 7$." },
  { codigo: "EJ-002", materia: "Química", tema: "Estructura atómica", enunciado: "¿Cuál es el símbolo del potasio?", opcion_a: "P", opcion_b: "K", opcion_c: "Po", opcion_d: "Pt", opcion_e: "", correcta: "B", explicacion: "Viene del latín kalium. La P es del fósforo." },
];
const ANCHOS: Partial<Record<(typeof COLUMNAS)[number], number>> = { enunciado: 52, explicacion: 52, materia: 16, tema: 24 };

export const GET = () =>
  responder(async () => {
    await conSesion("docente", async () => null);
    // Todo va como texto: así Excel no convierte «1/2» en una fecha.
    const datos: Row[] = [
      COLUMNAS.map((c) => ({ value: c, type: String, fontWeight: "bold" as const, backgroundColor: "#DCF2E1" })),
      ...EJEMPLOS.map((e) => COLUMNAS.map((c) => ({ value: e[c], type: String, format: "@", wrap: true, alignVertical: "top" as const }))),
      ...Array.from({ length: 200 }, () => COLUMNAS.map(() => ({ value: "", type: String, format: "@" }))),
    ];
    const libro = await writeXlsxFile(datos, { sheet: "Preguntas", columns: COLUMNAS.map((c) => ({ width: ANCHOS[c] ?? 14 })), stickyRowsCount: 1 }).toBuffer();
    return new Response(new Uint8Array(libro), {
      headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": 'attachment; filename="plantilla-preguntas-cupo.xlsx"', "cache-control": "no-store" },
    });
  });
