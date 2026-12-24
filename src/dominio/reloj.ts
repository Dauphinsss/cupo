/** Las respuestas marcadas sin conexión pueden llegar hasta 10 minutos después del límite. */
export const TOLERANCIA_MS = 10 * 60_000;
/** Sin noticias por este tiempo, la sala muestra al alumno sin señal. */
export const SIN_SENAL_MS = 25_000;
export const LATIDO_MS = 10_000;

export const limiteDe = (inicio: Date, minutos: number, cierra: Date | null) =>
  new Date(Math.min(inicio.getTime() + minutos * 60_000, cierra?.getTime() ?? Infinity));

export type Momento = "a-tiempo" | "tarde" | "cerrado";
export const momentoDe = (ahora: Date, limite: Date): Momento => {
  const paso = ahora.getTime() - limite.getTime();
  return paso <= 2000 ? "a-tiempo" : paso <= TOLERANCIA_MS ? "tarde" : "cerrado";
};

const dos = (n: number) => String(n).padStart(2, "0");
export function enReloj(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${dos(Math.floor(s / 3600))}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
}
