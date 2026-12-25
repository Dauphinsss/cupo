/** Un examen entregado: su total de aciertos y si acertó cada pregunta. */
export type Entrega = { aciertos: number; bien: ReadonlySet<string> };
export type Lectura = "pocos-datos" | "revisar" | "no-separa" | "muy-facil" | "muy-dificil" | "sirve";
export type AnalisisPregunta = {
  id: string;
  n: number;
  /** Proporción de alumnos que acertó. 1 es que la acertaron todos. */
  dificultad: number;
  /** Aciertos del 27 % con mejor nota menos los del 27 % con peor nota. Va de −1 a 1. */
  discriminacion: number;
  mejores: number;
  bajos: number;
  tamanoGrupo: number;
  lectura: Lectura;
};

export const MINIMO_ENTREGAS = 10;

export function analizar(ids: readonly string[], entregas: readonly Entrega[]): AnalisisPregunta[] {
  const n = entregas.length;
  const tamanoGrupo = n < 2 ? 0 : Math.max(1, Math.round(n * 0.27));
  return ids.map((id) => {
    // Se descuenta la propia pregunta de la nota: si no, cada pregunta se ayudaría a sí misma a parecer buena.
    const orden = entregas
      .map((e) => ({ resto: e.aciertos - (e.bien.has(id) ? 1 : 0), bien: e.bien.has(id) }))
      .sort((a, b) => b.resto - a.resto);
    const mejores = orden.slice(0, tamanoGrupo).filter((x) => x.bien).length;
    const bajos = tamanoGrupo ? orden.slice(-tamanoGrupo).filter((x) => x.bien).length : 0;
    const dificultad = n ? orden.filter((x) => x.bien).length / n : 0;
    const discriminacion = tamanoGrupo ? (mejores - bajos) / tamanoGrupo : 0;
    return { id, n, dificultad, discriminacion, mejores, bajos, tamanoGrupo, lectura: leer(n, dificultad, discriminacion, bajos - mejores) };
  });
}

function leer(n: number, dificultad: number, discriminacion: number, ventajaDeBajos: number): Lectura {
  if (n < MINIMO_ENTREGAS) return "pocos-datos";
  // Un solo alumno de diferencia puede ser casualidad: no alcanza para dudar de la clave.
  if (ventajaDeBajos >= 2 && discriminacion <= -0.15) return "revisar";
  if (dificultad > 0.9) return "muy-facil";
  if (dificultad < 0.15) return "muy-dificil";
  if (discriminacion < 0.2) return "no-separa";
  return "sirve";
}

export const LECTURAS: Record<Lectura, { titulo: string; consejo: string }> = {
  "pocos-datos": { titulo: "Faltan datos", consejo: `Hacen falta al menos ${MINIMO_ENTREGAS} exámenes entregados.` },
  revisar: { titulo: "Revisar la respuesta", consejo: "La aciertan más los de nota baja. Puede tener mal la respuesta o el enunciado." },
  "no-separa": { titulo: "No separa", consejo: "La aciertan casi igual los de nota alta y los de nota baja." },
  "muy-facil": { titulo: "Muy fácil", consejo: "Casi todos la aciertan." },
  "muy-dificil": { titulo: "Muy difícil", consejo: "Casi nadie la acierta." },
  sirve: { titulo: "Sirve", consejo: "La aciertan más quienes tienen mejor nota." },
};
