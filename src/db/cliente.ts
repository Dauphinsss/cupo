import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as esquema from "./esquema";

export type Base = NodePgDatabase<typeof esquema>;

const global_ = globalThis as unknown as { fondo?: pg.Pool };

/** La aplicación entra con un rol sin privilegios, al que PostgreSQL sí le aplica las políticas por fila. */
export const fondo = (global_.fondo ??= new pg.Pool({
  connectionString: process.env.DATABASE_URL ?? "postgres://cupo_app:cupo_app@localhost:5434/cupo",
  max: Number(process.env.DB_CONEXIONES ?? 20),
  // Se quedan abiertas durante la espera: a la hora de empezar no hay que volver a conectarse.
  idleTimeoutMillis: 5 * 60_000,
}));

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const esUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/**
 * Abre una transacción que solo ve las filas de un instituto.
 * `set local` termina con la transacción, así que la conexión vuelve limpia al grupo.
 */
export async function conInstituto<T>(institutoId: string, tarea: (db: Base) => Promise<T>): Promise<T> {
  if (!esUuid(institutoId)) throw new Error("Instituto no válido");
  const c = await fondo.connect();
  let roto: Error | undefined;
  try {
    // El valor ya se validó como UUID. Van juntos para ahorrar un viaje a la base.
    await c.query(`begin; set local app.instituto_id = '${institutoId}'`);
    const r = await tarea(drizzle(c, { schema: esquema }));
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch((x: Error) => { roto = x; });
    throw e;
  } finally {
    c.release(roto);
  }
}

/** Sin instituto fijado. Solo sirve para leer nombre y color, que son públicos. */
export const publico = drizzle(fondo, { schema: esquema });
