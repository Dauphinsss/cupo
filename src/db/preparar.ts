/** Aplica las migraciones, fija la clave del rol de la aplicación y carga los datos de ejemplo si no hay. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
import * as esquema from "./esquema";
import { hayDatos, sembrar } from "./semilla";

export async function preparar(url: string, op: { claveApp?: string; claveDemo?: string; sembrar?: boolean; carpeta?: string } = {}) {
  const cliente = new pg.Client({ connectionString: url });
  await cliente.connect();
  try {
    const db = drizzle(cliente, { schema: esquema });
    // Evita que dos arranques a la vez migren en paralelo.
    await cliente.query("select pg_advisory_lock(727001)");
    await migrate(db, { migrationsFolder: op.carpeta ?? "drizzle" });
    await cliente.query(`alter role cupo_app password ${pg.escapeLiteral(op.claveApp ?? "cupo_app")}`);
    if (op.sembrar !== false && !(await hayDatos(db))) {
      await sembrar(db, op.claveDemo ?? "cupo-demo");
      return "con datos de ejemplo nuevos";
    }
    return "al día";
  } finally {
    await cliente.end();
  }
}

if (process.argv[1]?.match(/preparar\.(ts|mjs)$/)) {
  const inicio = Date.now();
  const r = await preparar(process.env.DATABASE_URL_ADMIN ?? "postgres://cupo:cupo@localhost:5434/cupo", {
    claveApp: process.env.APP_CLAVE, claveDemo: process.env.DEMO_CLAVE, sembrar: process.env.SEMBRAR !== "0",
  });
  console.log(`Base ${r} (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
}
