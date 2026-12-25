import { azar, barajarOpciones } from "../src/dominio/mezcla";
import type { Semilla } from "./base";
import biologia from "./biologia";
import fisica from "./fisica";
import fundamentos from "./fundamentos";
import lectura from "./lectura";
import matematicas from "./matematicas";
import morfofuncion from "./morfofuncion";
import nivelExamen from "./nivel-examen";
import quimica from "./quimica";
import razonamiento from "./razonamiento";
import salud from "./salud";

const PREFIJO: Record<string, string> = {
  "Aritmética y Álgebra": "ALG", "Geometría y Trigonometría": "GEO", Física: "FIS", Química: "QUI", Biología: "BIO", Morfofunción: "MOR",
  "Educación en salud e investigación": "SAL", "Comprensión lectora": "LEC", "Fundamentos económicos": "ECO", "Razonamiento verbal y lógico": "RAZ",
};

export const semillas: Semilla[] = [matematicas, fisica, quimica, biologia, nivelExamen, morfofuncion, salud, lectura, fundamentos, razonamiento].flat();

/** Listas para guardar: con código y con la correcta en un lugar cualquiera, pero siempre el mismo. */
const cuenta: Record<string, number> = {};
export const preguntasListas = semillas.map((p) => {
  const n = (cuenta[p.materia] = (cuenta[p.materia] ?? 0) + 1);
  const orden = barajarOpciones(p.opciones, azar(n * 977 + p.enunciado.length * 31));
  return {
    codigo: `${PREFIJO[p.materia]}-${String(n).padStart(3, "0")}`,
    materia: p.materia,
    tema: p.tema,
    enunciado: p.enunciado,
    opciones: orden.map((k) => ({ texto: p.opciones[k]! })),
    correcta: orden.indexOf(0),
    explicacion: p.explicacion,
    figura: p.figura,
  };
});
