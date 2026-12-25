import "server-only";
import { eq, sql } from "drizzle-orm";
import { type Base, conInstituto } from "@/db/cliente";
import { facultades, simulacroPreguntas, simulacros } from "@/db/esquema";
import { SIN_SENAL_MS } from "@/dominio/reloj";

export type Estado = "esperando" | "rindiendo" | "sin-senal" | "entregado";
/** Lo que se sabe de un alumno en la sala. `n` son sus respuestas. */
export type EnSala = { id: string; nombre: string; estado: Estado; n: number };
export type Foto = { ahora: number; total: number; alumnos: EnSala[] };
/** Los que ya estaban solo mandan lo que se mueve; los que recién llegan, todo. */
export type Cambios = { ahora: number; cambios: [id: string, estado: Estado, n: number][]; nuevos: EnSala[]; fuera: string[] };
type Aviso = { tipo: "foto"; datos: Foto } | { tipo: "cambios"; datos: Cambios } | { tipo: "latido"; datos: { ahora: number } };
type Oyente = (a: Aviso) => void;

const CADA_MS = 1000;
const LATIDOS = 10;

type FilaSala = { id: string; nombre: string; apodo: string; invitado: boolean; empezo: boolean; respondidas: number | null; visto: Date | null; entregado: Date | null };

/**
 * En un simulacro programado están todos los alumnos del instituto: se ve también quién falta.
 * En una práctica solo quienes la empezaron.
 */
export async function leerSala(db: Base, simulacroId: string, conAusentes: boolean): Promise<EnSala[]> {
  const { rows } = await db.execute<FilaSala>(sql`
    select u.id, u.nombre, u.apodo, u.invitado, i.id is not null as empezo, i.respondidas, i.visto, i.entregado
    from usuarios u
    left join lateral (
      select id, respondidas, visto, entregado from intentos
      where simulacro_id = ${simulacroId}::uuid and alumno_id = u.id order by numero desc limit 1
    ) i on true
    where u.rol = 'alumno' and (i.id is not null or (${conAusentes} and not u.invitado))
    order by u.nombre, u.id`);
  const ahora = Date.now();
  return rows.map((f) => ({
    id: f.id,
    nombre: f.invitado ? `${f.apodo} (invitado)` : f.nombre,
    n: f.respondidas ?? 0,
    estado: !f.empezo ? "esperando" : f.entregado ? "entregado" : ahora - new Date(f.visto!).getTime() > SIN_SENAL_MS ? "sin-senal" : "rindiendo",
  }));
}

/**
 * Pregunta a la base una vez por segundo y reparte el resultado entre todos los que miran la misma sala.
 * No guarda nada propio: con dos procesos, cada uno sondea por su lado y muestran lo mismo.
 */
class Vigia {
  private oyentes = new Set<Oyente>();
  private alumnos: Map<string, EnSala> | null = null;
  private reloj: ReturnType<typeof setTimeout> | undefined;
  private callados = 0;
  private vivo = true;

  constructor(private institutoId: string, private simulacroId: string, private conAusentes: boolean, private total: number, private alVaciarse: () => void) {
    void this.sondear();
  }

  oir(o: Oyente) {
    this.oyentes.add(o);
    if (this.alumnos) o(this.foto());
    return () => {
      this.oyentes.delete(o);
      if (this.oyentes.size || !this.vivo) return;
      this.vivo = false;
      clearTimeout(this.reloj);
      this.alVaciarse();
    };
  }

  private foto(): Aviso {
    return { tipo: "foto", datos: { ahora: Date.now(), total: this.total, alumnos: [...this.alumnos!.values()] } };
  }
  private repartir(a: Aviso) {
    this.callados = 0;
    for (const o of this.oyentes) o(a);
  }

  private async sondear() {
    try {
      const filas = await conInstituto(this.institutoId, (db) => leerSala(db, this.simulacroId, this.conAusentes));
      if (!this.vivo) return;
      const antes = this.alumnos;
      this.alumnos = new Map(filas.map((f) => [f.id, f]));
      if (!antes) this.repartir(this.foto());
      else {
        const cambios: Cambios["cambios"] = [];
        const nuevos: EnSala[] = [];
        for (const f of filas) {
          const a = antes.get(f.id);
          if (!a || a.nombre !== f.nombre) nuevos.push(f);
          else if (a.estado !== f.estado || a.n !== f.n) cambios.push([f.id, f.estado, f.n]);
        }
        const fuera = [...antes.keys()].filter((id) => !this.alumnos!.has(id));
        if (cambios.length || nuevos.length || fuera.length) this.repartir({ tipo: "cambios", datos: { ahora: Date.now(), cambios, nuevos, fuera } });
        else if (++this.callados >= LATIDOS) this.repartir({ tipo: "latido", datos: { ahora: Date.now() } });
      }
    } catch (e) {
      // Sin base no hay latido: el navegador nota el silencio y lo avisa.
      console.error("La sala no pudo leer la base:", (e as Error).message);
    }
    if (this.vivo) this.reloj = setTimeout(() => void this.sondear(), CADA_MS);
  }
}

const global_ = globalThis as unknown as { vigias?: Map<string, Vigia> };
const vigias = (global_.vigias ??= new Map());

export function mirarSala(institutoId: string, sim: { id: string; modo: "practica" | "programado"; total: number }, oyente: Oyente) {
  const k = `${institutoId}/${sim.id}`;
  let v = vigias.get(k);
  if (!v) {
    v = new Vigia(institutoId, sim.id, sim.modo === "programado", sim.total, () => vigias.delete(k));
    vigias.set(k, v);
  }
  return v.oir(oyente);
}
/** Para las pruebas: cuántas salas se están sondeando. */
export const salasAbiertas = () => vigias.size;

export async function simulacroDe(db: Base, id: string) {
  const [f] = await db
    .select({
      id: simulacros.id, titulo: simulacros.titulo, modo: simulacros.modo, abre: simulacros.abre, cierra: simulacros.cierra, minutos: simulacros.minutos,
      puntosCorrecta: simulacros.puntosCorrecta, puntosIncorrecta: simulacros.puntosIncorrecta, facultad: facultades.nombre,
      total: sql<number>`(select count(*)::int from ${simulacroPreguntas} sp where sp.simulacro_id = ${simulacros.id})`,
    })
    .from(simulacros)
    .innerJoin(facultades, eq(facultades.id, simulacros.facultadId))
    .where(eq(simulacros.id, id));
  return f ?? null;
}
export type SimulacroPanel = NonNullable<Awaited<ReturnType<typeof simulacroDe>>>;
