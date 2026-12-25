/**
 * Preguntas propias de Cupo. En cada una, la primera opción es la correcta; el orden se mezcla al cargarlas.
 * Las numéricas llevan `calculo`, que resuelve el problema por su cuenta. Una prueba compara ese resultado con las opciones.
 */
export type Semilla = {
  materia: string;
  tema: string;
  enunciado: string;
  opciones: string[];
  valores?: number[];
  calculo?: () => number;
  explicacion: string;
  figura?: string;
};

/** Coma para los decimales, como se escribe en Bolivia, y punto de millar desde 10.000. */
export const comoNumero = (n: number) => (Math.abs(n) >= 10000 ? n.toLocaleString("es-BO") : String(n).replace(".", ",")).replace(/^-/, "−");

export function materia(nombre: string) {
  const lista: Semilla[] = [];
  return {
    lista,
    /** Conceptual. */
    con: (tema: string, enunciado: string, opciones: string[], explicacion: string, figura?: string) =>
      void lista.push({ materia: nombre, tema, enunciado, opciones, explicacion, figura }),
    /** Numérica: `unidad` es un texto que va después del número o una función que arma la opción. */
    num: (tema: string, enunciado: string, valores: number[], unidad: string | ((n: number) => string), calculo: () => number, explicacion: string, figura?: string) =>
      void lista.push({
        materia: nombre, tema, enunciado, valores, calculo, explicacion, figura,
        opciones: valores.map((v) => (typeof unidad === "function" ? unidad(v) : `${comoNumero(v)}${unidad ? `\u00a0${unidad}` : ""}`)),
      }),
    /** Numérica con opciones escritas a mano, como las fracciones. */
    frac: (tema: string, enunciado: string, opciones: [string, number][], calculo: () => number, explicacion: string) =>
      void lista.push({ materia: nombre, tema, enunciado, calculo, explicacion, opciones: opciones.map((o) => o[0]), valores: opciones.map((o) => o[1]) }),
  };
}
