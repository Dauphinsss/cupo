const DIA = 86_400_000;
/** Mañana, a los 3 días, a la semana, a los 16 días. Después se da por aprendida. */
export const ESCALONES = [1, 3, 7, 16] as const;

export type Repaso = { escalon: number; toca: Date };

export const alFallar = (ahora: Date): Repaso => ({ escalon: 0, toca: new Date(ahora.getTime() + ESCALONES[0] * DIA) });

/** Al acertar sube un escalón. Devuelve `null` cuando ya pasó el último. */
export function siguienteRepaso(escalon: number, acierto: boolean, ahora: Date): Repaso | null {
  if (!acierto) return alFallar(ahora);
  const dias = ESCALONES[escalon + 1];
  return dias === undefined ? null : { escalon: escalon + 1, toca: new Date(ahora.getTime() + dias * DIA) };
}
