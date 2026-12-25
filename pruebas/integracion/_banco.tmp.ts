import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as esquema from "../../src/db/esquema";
const c = new pg.Pool({ max: 1 });
for (const [n, f] of [["con esquema", () => drizzle(c, { schema: esquema })], ["sin esquema", () => drizzle(c)]] as const) {
  for (let i = 0; i < 300; i++) f();
  const t = performance.now(); for (let i = 0; i < 1000; i++) f(); console.log(n, ((performance.now() - t) / 1000).toFixed(3), "ms por transacción");
}
