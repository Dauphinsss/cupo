import { describe, expect, it } from "vitest";
import { preguntasListas, semillas } from "../../contenido";
import { errorDeFormula } from "../../src/dominio/importacion";

const cerca = (a: number, b: number) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-6);

describe("banco de preguntas", () => {
  it("tiene al menos 240, con 15 o más por materia", () => {
    expect(semillas.length).toBeGreaterThanOrEqual(240);
    for (const m of new Set(semillas.map((p) => p.materia))) expect(semillas.filter((p) => p.materia === m).length, m).toBeGreaterThanOrEqual(15);
  });
  it("no repite enunciados", () => expect(new Set(semillas.map((p) => p.enunciado)).size).toBe(semillas.length));

  describe.each(semillas.map((p) => [p.enunciado.slice(0, 70), p] as const))("%s", (_, p) => {
    it("está completa y sus fórmulas se entienden", () => {
      expect([4, 5]).toContain(p.opciones.length);
      expect(new Set(p.opciones).size).toBe(p.opciones.length);
      expect(p.explicacion.length).toBeGreaterThan(8);
      for (const t of [p.enunciado, p.explicacion, ...p.opciones]) expect(errorDeFormula(t), t).toBeNull();
    });
    if (p.calculo)
      it("el cálculo da la opción correcta y ninguna otra", () => {
        const r = p.calculo!();
        expect(cerca(r, p.valores![0]!), `calculado ${r}, correcta ${p.valores![0]}`).toBe(true);
        for (const v of p.valores!.slice(1)) expect(cerca(r, v), `también cumple ${v}`).toBe(false);
      });
  });

  it("al mezclar conserva la correcta y no la deja siempre en el mismo lugar", () => {
    preguntasListas.forEach((q, i) => expect(q.opciones[q.correcta]!.texto).toBe(semillas[i]!.opciones[0]));
    for (const k of [0, 1, 2, 3]) expect(preguntasListas.filter((q) => q.correcta === k).length).toBeGreaterThan(semillas.length * 0.15);
  });
});
