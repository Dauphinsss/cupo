import { azar, barajar } from "../src/dominio/mezcla";
import biologia from "./biologia";
import fisica from "./fisica";
import matematicas from "./matematicas";
import quimica from "./quimica";

const PREFIJO: Record<string, string> = { Matemáticas: "MAT", Física: "FIS", Química: "QUI", Biología: "BIO" };

export const semillas = [matematicas, fisica, quimica, biologia].flat();

/** Listas para guardar: con código y con la correcta en un lugar cualquiera, pero siempre el mismo. */
export const preguntasListas = [matematicas, fisica, quimica, biologia].flatMap((lista) =>
  lista.map((p, i) => {
    const orden = barajar(p.opciones.map((_, k) => k), azar(i * 977 + p.enunciado.length * 31));
    return {
      codigo: `${PREFIJO[p.materia]}-${String(i + 1).padStart(3, "0")}`,
      materia: p.materia,
      tema: p.tema,
      enunciado: p.enunciado,
      opciones: orden.map((k) => ({ texto: p.opciones[k]! })),
      correcta: orden.indexOf(0),
      explicacion: p.explicacion,
      figura: p.figura,
    };
  }),
);
