import { eq } from "drizzle-orm";
import type pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conInstituto, fondo, publico } from "@/db/cliente";
import { institutos, preguntas, sesiones } from "@/db/esquema";
import { buscarSesion, nuevaSesion, partirGalleta } from "@/servidor/sesion";
import { crearInstituto, db as todo, dueno, type Escuela } from "./apoyo";

let a: Escuela, b: Escuela;
// La lista sale del catálogo, no de un arreglo escrito a mano: una tabla nueva entra sola en estas pruebas.
const { rows: tablas } = await dueno.query<{ tabla: string }>(
  "select c.relname as tabla from pg_class c join pg_attribute x on x.attrelid = c.oid and x.attname = 'instituto_id' and not x.attisdropped where c.relkind in ('r','p') and c.relnamespace = 'public'::regnamespace order by 1",
);

beforeAll(async () => { a = await crearInstituto(); b = await crearInstituto(); });
afterAll(async () => { await fondo.end(); await dueno.end(); });

/** Corre como la aplicación, con el instituto dado, y deshace lo que haya hecho. */
async function como<T>(institutoId: string | null, f: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await fondo.connect();
  try {
    await c.query("begin");
    if (institutoId) await c.query("select set_config('app.instituto_id', $1, true)", [institutoId]);
    return await f(c);
  } finally {
    await c.query("rollback");
    c.release();
  }
}
const filaDe = async (tabla: string, institutoId: string) => (await dueno.query(`select to_jsonb(t) as fila from ${tabla} t where instituto_id = $1 limit 1`, [institutoId])).rows[0]?.fila;
const SIN_PERMISO = { code: "42501" };

describe("cada instituto solo ve lo suyo", () => {
  it("el catálogo encuentra las tablas", () => expect(tablas.length).toBeGreaterThanOrEqual(12));

  describe.each(tablas)("$tabla", ({ tabla }) => {
    it("tiene la seguridad por filas activa y con una política", async () => {
      const { rows } = await dueno.query("select relrowsecurity as activa, (select count(*)::int from pg_policy p where p.polrelid = c.oid) as politicas from pg_class c where oid = $1::regclass", [tabla]);
      expect(rows[0].activa).toBe(true);
      expect(rows[0].politicas).toBeGreaterThan(0);
    });
    it("lee lo propio y nada de lo ajeno", async () => {
      expect(await filaDe(tabla, b.institutoId), "falta una fila de ejemplo en crearInstituto").toBeDefined();
      const r = await como(a.institutoId, (c) => c.query(`select count(*) filter (where instituto_id = $1)::int as propias, count(*) filter (where instituto_id <> $1)::int as ajenas from ${tabla}`, [a.institutoId]));
      expect(r.rows[0].propias).toBeGreaterThan(0);
      expect(r.rows[0].ajenas).toBe(0);
    });
    it("no cambia ni borra lo ajeno", async () => {
      const [u, d] = await como(a.institutoId, async (c) => [
        await c.query(`update ${tabla} set instituto_id = instituto_id where instituto_id = $1`, [b.institutoId]),
        await c.query(`delete from ${tabla} where instituto_id = $1`, [b.institutoId]),
      ]);
      expect([u!.rowCount, d!.rowCount]).toEqual([0, 0]);
    });
    it("no inserta a nombre de otro", async () => {
      const fila = await filaDe(tabla, b.institutoId);
      await expect(como(a.institutoId, (c) => c.query(`insert into ${tabla} select * from jsonb_populate_record(null::${tabla}, $1::jsonb)`, [JSON.stringify(fila)]))).rejects.toMatchObject(SIN_PERMISO);
    });
    it("no regala filas propias a otro", async () => {
      await expect(como(a.institutoId, (c) => c.query(`update ${tabla} set instituto_id = $1`, [b.institutoId]))).rejects.toMatchObject(SIN_PERMISO);
    });
    it("sin instituto fijado no se ve ninguna fila", async () => {
      expect((await como(null, (c) => c.query(`select count(*)::int as n from ${tabla}`))).rows[0].n).toBe(0);
    });
  });

  it("el nombre y el color son públicos, pero solo los cambia su instituto", async () => {
    expect((await publico.select().from(institutos)).map((i) => i.id)).toEqual(expect.arrayContaining([a.institutoId, b.institutoId]));
    const cambio = await conInstituto(a.institutoId, (db) => db.update(institutos).set({ color: "#000000" }).where(eq(institutos.id, b.institutoId)));
    expect(cambio.rowCount).toBe(0);
    await expect(como(a.institutoId, (c) => c.query("delete from institutos where id = $1", [a.institutoId]))).rejects.toMatchObject(SIN_PERMISO);
    await expect(como(a.institutoId, (c) => c.query("insert into institutos (slug, nombre, color) values ('x', 'x', '#000000')"))).rejects.toMatchObject(SIN_PERMISO);
  });
});

describe("rol y conexiones", () => {
  it("la aplicación no es superusuario, no salta políticas y no es dueña de las tablas", async () => {
    const { rows } = await fondo.query("select rolname, rolsuper, rolbypassrls, rolcreaterole, rolcreatedb, (select count(*)::int from pg_class where relowner = r.oid) as propias from pg_roles r where rolname = current_user");
    expect(rows[0]).toEqual({ rolname: "cupo_app", rolsuper: false, rolbypassrls: false, rolcreaterole: false, rolcreatedb: false, propias: 0 });
  });
  it("no puede apagar la seguridad ni cambiar de rol", async () => {
    await expect(fondo.query("alter table preguntas disable row level security")).rejects.toMatchObject(SIN_PERMISO);
    await expect(fondo.query("set role cupo")).rejects.toMatchObject(SIN_PERMISO);
  });
  it("el instituto no se queda en la conexión al terminar, salga bien o mal", async () => {
    await Promise.all(Array.from({ length: 20 }, () => conInstituto(a.institutoId, (db) => db.select().from(preguntas))));
    await Promise.allSettled(Array.from({ length: 20 }, () => conInstituto(a.institutoId, async () => { throw new Error("a propósito"); })));
    const clientes = await Promise.all(Array.from({ length: 20 }, () => fondo.connect()));
    try {
      for (const c of clientes) {
        expect((await c.query("select nullif(current_setting('app.instituto_id', true), '') as v")).rows[0].v).toBeNull();
        expect((await c.query("select count(*)::int as n from preguntas")).rows[0].n).toBe(0);
      }
    } finally {
      for (const c of clientes) c.release();
    }
  });
  it("muchos institutos a la vez no se mezclan", async () => {
    const r = await Promise.all(Array.from({ length: 60 }, (_, i) => { const e = i % 2 ? a : b; return conInstituto(e.institutoId, async (db) => ({ e, ids: (await db.select({ i: preguntas.institutoId }).from(preguntas)).map((x) => x.i) })); }));
    for (const { e, ids } of r) expect(new Set(ids)).toEqual(new Set([e.institutoId]));
  });
  it("un instituto que no es UUID no llega a la base", async () => {
    await expect(conInstituto("x'; drop table preguntas; --", async () => 1)).rejects.toThrow("Instituto no válido");
  });
});

describe("sesión", () => {
  const abrir = async (galleta: string) => { const g = partirGalleta(galleta)!; return conInstituto(g.institutoId, (db) => buscarSesion(db, g.token)); };
  it("vale en su instituto y no en otro, aunque se cambie la galleta", async () => {
    const galleta = await conInstituto(a.institutoId, (db) => nuevaSesion(db, a.institutoId, a.alumno.usuarioId));
    expect(await abrir(galleta)).toMatchObject({ usuarioId: a.alumno.usuarioId, institutoId: a.institutoId, rol: "alumno" });
    expect(await abrir(`${b.institutoId}.${galleta.split(".")[1]}`)).toBeNull();
  });
  it("no guarda el token, solo su huella, y no vale si venció", async () => {
    const galleta = await conInstituto(a.institutoId, (db) => nuevaSesion(db, a.institutoId, a.alumno.usuarioId));
    const token = galleta.split(".")[1]!;
    const filas = await todo.select().from(sesiones).where(eq(sesiones.usuarioId, a.alumno.usuarioId));
    expect(filas.some((f) => f.huella === token)).toBe(false);
    await todo.update(sesiones).set({ vence: new Date(Date.now() - 1000) }).where(eq(sesiones.usuarioId, a.alumno.usuarioId));
    expect(await abrir(galleta)).toBeNull();
  });
  it("no se crea para un usuario de otro instituto", async () => {
    await expect(conInstituto(a.institutoId, (db) => nuevaSesion(db, a.institutoId, b.alumno.usuarioId))).rejects.toThrow();
  });
  it("una galleta mal hecha se descarta", () => {
    for (const g of [undefined, "", "x.y", `${a.institutoId}.corto`, `no-uuid.${"a".repeat(43)}`]) expect(partirGalleta(g)).toBeNull();
  });
});
