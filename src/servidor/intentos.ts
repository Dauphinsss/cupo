import "server-only";
import { randomInt } from "node:crypto";
import { and, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { type Base, conInstituto, publico } from "@/db/cliente";
import { institutos, intentos, repasos, respuestas, sesiones, simulacros, usuarios } from "@/db/esquema";
import { calificar } from "@/dominio/puntaje";
import { claveOcultaHasta, limiteDe, momentoDe, TOLERANCIA_MS } from "@/dominio/reloj";
import { alFallar } from "@/dominio/repaso";
import { copiaDe, paseDe } from "./contenido";
import { Fallo, type Sesion } from "./sesion";

export const cambio = z.object({
  preguntaId: z.uuid(),
  opcion: z.number().int().min(0).max(4).nullable(),
  marcada: z.boolean(),
  tiempoMs: z.number().int().min(0).max(86_400_000),
  secuencia: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
});
export type Cambio = z.infer<typeof cambio>;
export const envio = z.object({ cambios: z.array(cambio).max(300) });

export type Inicio = {
  intentoId: string; semilla: number; mezclar: boolean; version: number; pase: string; titulo: string;
  ahora: number; limite: number; respuestas: Cambio[];
};

const ADELANTO_MS = 1000;

/** `entregadoId` avisa que ya lo rindió. No es un error: si lo fuera, la transacción se desharía y el cierre se perdería. */
export async function empezar(db: Base, s: Sesion, simulacroId: string, ahora = new Date()): Promise<Inicio | { entregadoId: string }> {
  const [sim] = await db.select().from(simulacros).where(eq(simulacros.id, simulacroId));
  if (!sim) throw new Fallo(404, "Este simulacro no existe.");
  // La página empieza sola a la hora exacta y los relojes se desvían unos milisegundos: se acepta hasta un segundo antes,
  // pero el tiempo corre desde la apertura.
  if (sim.abre.getTime() - ahora.getTime() > ADELANTO_MS) throw new Fallo(425, "Todavía no empieza.", "temprano");
  const inicio = ahora < sim.abre ? sim.abre : ahora;

  const [ultimo] = await db.select().from(intentos).where(and(eq(intentos.simulacroId, simulacroId), eq(intentos.alumnoId, s.usuarioId))).orderBy(desc(intentos.numero)).limit(1);
  const vigente = ultimo && !ultimo.entregado && momentoDe(ahora, ultimo.limite) !== "cerrado";
  if (ultimo && !vigente && sim.modo === "programado") {
    if (!ultimo.entregado) await cerrarIntento(db, ultimo.id, ahora);
    return { entregadoId: ultimo.id };
  }
  let it = vigente ? ultimo : undefined;
  if (!it) {
    if (sim.cierra && ahora >= sim.cierra) throw new Fallo(410, "Este simulacro ya cerró.", "cerrado");
    if (ultimo && !ultimo.entregado) await cerrarIntento(db, ultimo.id, ahora);
    // Si el alumno toca dos veces, o abre dos pestañas, el segundo intento cae sobre el primero.
    [it] = await db
      .insert(intentos)
      .values({ institutoId: s.institutoId, simulacroId, alumnoId: s.usuarioId, numero: (ultimo?.numero ?? 0) + 1, semilla: randomInt(2 ** 31 - 1), inicio, visto: ahora, limite: limiteDe(inicio, sim.minutos, sim.cierra) })
      .onConflictDoUpdate({ target: [intentos.simulacroId, intentos.alumnoId, intentos.numero], set: { visto: ahora } })
      .returning();
  }
  const previas = vigente ? await db.select().from(respuestas).where(eq(respuestas.intentoId, it!.id)) : [];
  return {
    intentoId: it!.id, semilla: it!.semilla, mezclar: sim.mezclar, version: sim.version, titulo: sim.titulo, pase: paseDe(s.institutoId, simulacroId, sim.version),
    ahora: Date.now(), limite: it!.limite.getTime(),
    respuestas: previas.map(({ preguntaId, opcion, marcada, tiempoMs, secuencia }) => ({ preguntaId, opcion, marcada, tiempoMs, secuencia })),
  };
}

export type Guardado = { ahora: number; limite: number; estado: "abierto" | "entregado" | "cerrado" };

export async function guardar(db: Base, s: Sesion, intentoId: string, cambios: Cambio[], ahora = new Date()): Promise<Guardado> {
  // Al actualizar queda bloqueada la fila: una entrega y un guardado del mismo alumno nunca se cruzan.
  const [it] = await db
    .update(intentos)
    .set({ visto: ahora })
    .where(and(eq(intentos.id, intentoId), eq(intentos.alumnoId, s.usuarioId)))
    .returning({ limite: intentos.limite, entregado: intentos.entregado, simulacroId: intentos.simulacroId });
  if (!it) throw new Fallo(404, "Este examen no existe.");
  const r = { ahora: Date.now(), limite: it.limite.getTime() };
  if (it.entregado) return { ...r, estado: "entregado" };
  const momento = momentoDe(ahora, it.limite);
  if (momento === "cerrado") {
    await cerrarIntento(db, intentoId, ahora);
    return { ...r, estado: "cerrado" };
  }
  if (cambios.length) {
    await db.execute(sql`
      insert into respuestas (instituto_id, intento_id, pregunta_id, opcion, marcada, tiempo_ms, secuencia)
      select ${s.institutoId}::uuid, ${intentoId}::uuid, x."preguntaId", x.opcion, x.marcada, x."tiempoMs", x.secuencia
      from jsonb_to_recordset(${JSON.stringify(sinRepetidas(cambios))}::jsonb) as x("preguntaId" uuid, opcion smallint, marcada boolean, "tiempoMs" integer, secuencia bigint)
      join simulacro_preguntas sp on sp.simulacro_id = ${it.simulacroId} and sp.pregunta_id = x."preguntaId"
      on conflict (intento_id, pregunta_id) do update
        set opcion = excluded.opcion, marcada = excluded.marcada, tiempo_ms = excluded.tiempo_ms, secuencia = excluded.secuencia
        where excluded.secuencia > respuestas.secuencia`);
    await db
      .update(intentos)
      .set({ respondidas: sql`(select count(*) from respuestas r where r.intento_id = ${intentoId} and r.opcion is not null)`, ...(momento === "tarde" ? { tarde: true } : {}) })
      .where(eq(intentos.id, intentoId));
  }
  return { ...r, estado: "abierto" };
}

const sinRepetidas = (cs: Cambio[]) => {
  const m = new Map<string, Cambio>();
  for (const c of cs) if ((m.get(c.preguntaId)?.secuencia ?? -1) < c.secuencia) m.set(c.preguntaId, c);
  return [...m.values()];
};

export async function entregar(db: Base, s: Sesion, intentoId: string, cambios: Cambio[], ahora = new Date()) {
  const g = await guardar(db, s, intentoId, cambios, ahora);
  if (g.estado === "abierto") await cerrarIntento(db, intentoId, ahora);
  return { intentoId };
}

/** Califica y cierra. Si ya estaba cerrado no hace nada, así que se puede repetir sin riesgo. */
export async function cerrarIntento(db: Base, intentoId: string, ahora = new Date()) {
  const [it] = await db
    .select({ id: intentos.id, institutoId: intentos.institutoId, alumnoId: intentos.alumnoId, simulacroId: intentos.simulacroId, limite: intentos.limite, entregado: intentos.entregado, version: simulacros.version, modo: simulacros.modo, claveAlCerrar: simulacros.claveAlCerrar, cierra: simulacros.cierra, puntosCorrecta: simulacros.puntosCorrecta, puntosIncorrecta: simulacros.puntosIncorrecta })
    .from(intentos)
    .innerJoin(simulacros, eq(simulacros.id, intentos.simulacroId))
    .where(eq(intentos.id, intentoId))
    .for("update", { of: intentos });
  if (!it || it.entregado) return;
  const { claves } = await copiaDe(it.institutoId, it.simulacroId, it.version, db);
  const suyas = await db.select({ preguntaId: respuestas.preguntaId, opcion: respuestas.opcion }).from(respuestas).where(eq(respuestas.intentoId, intentoId));
  const marcadas = new Map(suyas.map((r) => [r.preguntaId, r.opcion]));
  const r = calificar(claves, marcadas, it);
  await db
    .update(intentos)
    .set({ entregado: new Date(Math.min(ahora.getTime(), it.limite.getTime())), correctas: r.correctas, incorrectas: r.incorrectas, puntaje: r.puntaje, respondidas: r.correctas + r.incorrectas })
    .where(eq(intentos.id, intentoId));
  const falladas = claves.filter((c) => marcadas.get(c.id) !== c.correcta);
  if (falladas.length) {
    // No vuelve antes de que se puedan ver las respuestas.
    const p = alFallar(new Date(Math.max(ahora.getTime(), claveOcultaHasta(it, ahora)?.getTime() ?? 0)));
    await db
      .insert(repasos)
      .values(falladas.map((c) => ({ institutoId: it.institutoId, alumnoId: it.alumnoId, preguntaId: c.id, ...p })))
      .onConflictDoUpdate({ target: [repasos.alumnoId, repasos.preguntaId], set: { escalon: p.escalon, toca: sql`least(${repasos.toca}, excluded.toca)` } });
  }
}

/**
 * El docente corrigió cuál es la respuesta: se recalculan los exámenes ya entregados que tienen esa pregunta.
 * Quien ahora la tiene bien deja de repasarla, y quien la tiene mal empieza a hacerlo.
 */
export async function recalificar(db: Base, preguntaId: string, ahora = new Date()) {
  const r = await db.execute<{ id: string }>(sql`
    update intentos i
    set correctas = x.bien, incorrectas = x.mal,
        puntaje = round(greatest(0, x.bien * s.puntos_correcta - x.mal * s.puntos_incorrecta)::numeric, 2)
    from simulacros s, (
      select e.id, count(*) filter (where r.opcion = p.correcta)::int as bien, count(*) filter (where r.opcion <> p.correcta)::int as mal
      from intentos e
      join simulacro_preguntas sp on sp.simulacro_id = e.simulacro_id and sp.pregunta_id = ${preguntaId}
      left join respuestas r on r.intento_id = e.id
      left join preguntas p on p.id = r.pregunta_id
      group by e.id
    ) x
    where x.id = i.id and s.id = i.simulacro_id and i.entregado is not null
    returning i.id`);
  const ultimas = sql`(
    select distinct on (i.alumno_id) i.alumno_id, i.instituto_id, r.opcion is not distinct from p.correcta as bien
    from intentos i
    join simulacro_preguntas sp on sp.simulacro_id = i.simulacro_id and sp.pregunta_id = ${preguntaId}
    join preguntas p on p.id = sp.pregunta_id
    left join respuestas r on r.intento_id = i.id and r.pregunta_id = p.id
    where i.entregado is not null
    order by i.alumno_id, i.entregado desc)`;
  await db.execute(sql`delete from repasos d using ${ultimas} u where u.bien and d.alumno_id = u.alumno_id and d.pregunta_id = ${preguntaId}`);
  await db.execute(sql`
    insert into repasos (instituto_id, alumno_id, pregunta_id, escalon, toca)
    select u.instituto_id, u.alumno_id, ${preguntaId}, 0, ${alFallar(ahora).toca} from ${ultimas} u where not u.bien
    on conflict (alumno_id, pregunta_id) do nothing`);
  return r.rows.length;
}

/** Cierra los exámenes que nadie entregó y borra invitados y sesiones viejas. Corre cada 30 segundos. */
export async function barrer(ahora = new Date()) {
  let cerrados = 0;
  for (const { id } of await publico.select({ id: institutos.id }).from(institutos)) {
    cerrados += await conInstituto(id, async (db) => {
      const v = await db.select({ id: intentos.id }).from(intentos).where(and(isNull(intentos.entregado), lt(intentos.limite, new Date(ahora.getTime() - TOLERANCIA_MS)))).limit(500);
      for (const x of v) await cerrarIntento(db, x.id, ahora);
      await db.delete(sesiones).where(lt(sesiones.vence, ahora));
      const viejos = db.select({ id: usuarios.id }).from(usuarios).where(and(eq(usuarios.invitado, true), lt(usuarios.creado, new Date(ahora.getTime() - 2 * 86_400_000)))).limit(500);
      await db.delete(usuarios).where(inArray(usuarios.id, viejos));
      return v.length;
    });
  }
  return cerrados;
}
