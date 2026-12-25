/** Azar repetible: la misma semilla da siempre el mismo orden, en el navegador y en el servidor. */
export function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function barajar<T>(lista: readonly T[], r: () => number): T[] {
  const s = [...lista];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [s[i], s[j]] = [s[j]!, s[i]!];
  }
  return s;
}

const textoDe = (o: unknown) => (typeof o === "string" ? o : (o as { texto?: string }).texto ?? "");

/** Orden al azar de las opciones. «Ninguno» se queda al final, como en un examen de papel. */
export function barajarOpciones(opciones: readonly unknown[], r: () => number): number[] {
  const n = /^ningun[oa]( de (los|las) anteriores)?\.?$/i.test(textoDe(opciones.at(-1)).trim()) ? opciones.length - 1 : opciones.length;
  const orden = barajar(Array.from({ length: n }, (_, i) => i), r);
  return n < opciones.length ? [...orden, n] : orden;
}

export type EnVersion<T> = T & { orden: number[] };

/**
 * Versión de un alumno: cambia el orden de las preguntas dentro de cada materia y el de las opciones.
 * `orden[k]` dice qué opción original se muestra en el lugar k. Al servidor siempre viaja la original.
 */
export function versionDe<T extends { materia: string; opciones: unknown[] }>(preguntas: readonly T[], semilla: number, mezclar = true): EnVersion<T>[] {
  const r = azar(semilla);
  const materias = [...new Set(preguntas.map((p) => p.materia))];
  return materias.flatMap((m) => {
    const suyas = preguntas.filter((p) => p.materia === m);
    return (mezclar ? barajar(suyas, r) : suyas).map((p) => {
      const base = p.opciones.map((_, i) => i);
      return { ...p, orden: mezclar ? barajarOpciones(p.opciones, r) : base };
    });
  });
}
