import "server-only";
import { and, asc, desc, eq, isNotNull, sql } from "drizzle-orm";
import type { Base } from "@/db/cliente";
import { intentos, simulacros, usuarios } from "@/db/esquema";
import { type Grupo, temasFlojos } from "@/dominio/puntaje";

export type AlumnoLista = { id: string; nombre: string; usuario: string; apodo: string; rendidos: number; aciertos: number | null; ultimo: Date | null };

export async function listaAlumnos(db: Base): Promise<AlumnoLista[]> {
  const { rows } = await db.execute<{ id: string; nombre: string; usuario: string; apodo: string; rendidos: number; aciertos: number | null; ultimo: Date | string | null }>(sql`
    with preguntas_de as (select simulacro_id, count(*)::int as n from simulacro_preguntas group by simulacro_id)
    select u.id, u.nombre, u.usuario, u.apodo, count(i.id)::int as rendidos, sum(i.correctas)::float / nullif(sum(p.n), 0) as aciertos, max(i.inicio) as ultimo
    from usuarios u
    left join intentos i on i.alumno_id = u.id and i.entregado is not null
    left join preguntas_de p on p.simulacro_id = i.simulacro_id
    where u.rol = 'alumno' and not u.invitado
    group by u.id order by u.nombre`);
  return rows.map((f) => ({ ...f, ultimo: f.ultimo ? new Date(f.ultimo) : null }));
}

export type IntentoFicha = { id: string; simulacroId: string; titulo: string; modo: "practica" | "programado"; inicio: Date; correctas: number; total: number; puntaje: number };
export type Ficha = { alumno: { id: string; nombre: string; usuario: string; apodo: string }; intentos: IntentoFicha[]; materias: Grupo[]; temas: Grupo[]; flojos: ReturnType<typeof temasFlojos> };

/** Junta todos los simulacros entregados de un alumno. Las preguntas que dejó en blanco también cuentan. */
export async function fichaDe(db: Base, alumnoId: string): Promise<Ficha | null> {
  const [alumno] = await db
    .select({ id: usuarios.id, nombre: usuarios.nombre, usuario: usuarios.usuario, apodo: usuarios.apodo })
    .from(usuarios)
    .where(and(eq(usuarios.id, alumnoId), eq(usuarios.rol, "alumno"), eq(usuarios.invitado, false)));
  if (!alumno) return null;
  const hechos = await db
    .select({
      id: intentos.id, simulacroId: simulacros.id, titulo: simulacros.titulo, modo: simulacros.modo, inicio: intentos.inicio, correctas: intentos.correctas, puntaje: intentos.puntaje,
      total: sql<number>`(select count(*)::int from simulacro_preguntas sp where sp.simulacro_id = ${simulacros.id})`,
    })
    .from(intentos)
    .innerJoin(simulacros, eq(simulacros.id, intentos.simulacroId))
    .where(and(eq(intentos.alumnoId, alumnoId), isNotNull(intentos.entregado)))
    .orderBy(asc(intentos.inicio), desc(intentos.numero));
  const { rows } = await db.execute<{ materia: string; tema: string; total: number; correctas: number; blancos: number }>(sql`
    select m.nombre as materia, t.nombre as tema, count(*)::int as total,
      (count(*) filter (where r.opcion = p.correcta))::int as correctas,
      (count(*) filter (where r.opcion is null))::int as blancos
    from intentos i
    join simulacro_preguntas sp on sp.simulacro_id = i.simulacro_id
    join preguntas p on p.id = sp.pregunta_id
    join temas t on t.id = p.tema_id
    join materias m on m.id = t.materia_id
    left join respuestas r on r.intento_id = i.id and r.pregunta_id = p.id
    where i.alumno_id = ${alumnoId}::uuid and i.entregado is not null
    group by m.orden, m.nombre, t.nombre order by m.orden, t.nombre`);
  const temas: Grupo[] = rows.map((f) => ({ nombre: f.tema, materia: f.materia, total: f.total, correctas: f.correctas, blancos: f.blancos, incorrectas: f.total - f.correctas - f.blancos }));
  const materias: Grupo[] = [...new Set(temas.map((t) => t.materia))].map((m) => {
    const suyos = temas.filter((t) => t.materia === m);
    const suma = (k: "total" | "correctas" | "incorrectas" | "blancos") => suyos.reduce((n, t) => n + t[k], 0);
    return { nombre: m, materia: m, total: suma("total"), correctas: suma("correctas"), incorrectas: suma("incorrectas"), blancos: suma("blancos") };
  });
  return { alumno, intentos: hechos.map((h) => ({ ...h, correctas: h.correctas ?? 0, puntaje: h.puntaje ?? 0 })), materias, temas, flojos: temasFlojos(temas) };
}
