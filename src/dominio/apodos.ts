const ANIMALES = ["Cóndor", "Vicuña", "Jucumari", "Tatú", "Quirquincho", "Colibrí", "Taruca", "Zorro", "Vizcacha", "Paraba", "Suri", "Titi", "Halcón", "Carpincho", "Puma", "Guanaco"];
const RASGOS = ["veloz", "tenaz", "audaz", "valiente", "genial", "alegre", "paciente", "firme", "fugaz", "feliz", "ágil", "brillante"]; // Sirven para cualquier animal.

/** El ranking nunca muestra nombres reales: puede haber menores de edad. */
export function apodoAlAzar(r: () => number = Math.random) {
  const de = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)]!;
  return `${de(ANIMALES)} ${de(RASGOS)} ${10 + Math.floor(r() * 90)}`;
}
