export type Regla = { puntosCorrecta: number; puntosIncorrecta: number };
export type Calificable = { id: string; correcta: number; materia: string; tema: string };
export type Conteo = { total: number; correctas: number; incorrectas: number; blancos: number };
export type Resultado = Conteo & { puntaje: number; maximo: number; porMateria: Grupo[]; porTema: Grupo[] };
export type Grupo = Conteo & { nombre: string; materia: string };

const vacio = (): Conteo => ({ total: 0, correctas: 0, incorrectas: 0, blancos: 0 });
const redondear = (n: number) => Math.round(n * 100) / 100;

/** `puntosIncorrecta` se guarda positivo y se resta. El puntaje nunca baja de cero. */
export function calificar(preguntas: readonly Calificable[], respuestas: ReadonlyMap<string, number | null>, regla: Regla): Resultado {
  const todo = vacio();
  const materias = new Map<string, Grupo>();
  const temas = new Map<string, Grupo>();
  const grupo = (m: Map<string, Grupo>, clave: string, nombre: string, materia: string) => {
    let g = m.get(clave);
    if (!g) m.set(clave, (g = { nombre, materia, ...vacio() }));
    return g;
  };
  for (const p of preguntas) {
    const r = respuestas.get(p.id);
    const cual = r === null || r === undefined ? "blancos" : r === p.correcta ? "correctas" : "incorrectas";
    for (const c of [todo, grupo(materias, p.materia, p.materia, p.materia), grupo(temas, `${p.materia}/${p.tema}`, p.tema, p.materia)]) {
      c.total++;
      c[cual]++;
    }
  }
  return {
    ...todo,
    puntaje: redondear(Math.max(0, todo.correctas * regla.puntosCorrecta - todo.incorrectas * regla.puntosIncorrecta)),
    maximo: redondear(preguntas.length * regla.puntosCorrecta),
    porMateria: [...materias.values()],
    porTema: [...temas.values()],
  };
}

/** Nota sobre 100, sin decimales, como la publican las facultades. */
export const notaDe = (puntaje: number, maximo: number) => (maximo > 0 ? Math.round((puntaje / maximo) * 100) : 0);

/** Temas donde más falla, con al menos `minimo` preguntas vistas para no juzgar por una sola. */
export function temasFlojos(temas: readonly Grupo[], minimo = 2, cuantos = 5): (Grupo & { porcentaje: number })[] {
  return temas
    .filter((t) => t.total >= minimo)
    .map((t) => ({ ...t, porcentaje: Math.round((t.correctas / t.total) * 100) }))
    .filter((t) => t.porcentaje < 70)
    .sort((a, b) => a.porcentaje - b.porcentaje || b.total - a.total)
    .slice(0, cuantos);
}
