import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { type Base, conInstituto, esUuid } from "@/db/cliente";
import { institutos, sesiones, usuarios } from "@/db/esquema";

const GALLETA = "cupo_sesion";
const DIAS = 14;
const huella = (t: string) => createHash("sha256").update(t).digest("hex");

export type Sesion = {
  usuarioId: string; institutoId: string; rol: "alumno" | "docente"; nombre: string; apodo: string; invitado: boolean;
  instituto: { nombre: string; color: string; slug: string };
};

/**
 * La galleta lleva «instituto.token». El instituto solo dice en qué filas buscar:
 * si alguien lo cambia, su token no existe allí y la sesión no vale.
 */
export function partirGalleta(valor: string | undefined): { institutoId: string; token: string } | null {
  const [institutoId, token] = (valor ?? "").split(".");
  return esUuid(institutoId) && token && token.length >= 32 ? { institutoId, token } : null;
}

export async function buscarSesion(db: Base, token: string): Promise<Sesion | null> {
  const [f] = await db
    .select({
      usuarioId: usuarios.id, institutoId: usuarios.institutoId, rol: usuarios.rol, nombre: usuarios.nombre, apodo: usuarios.apodo, invitado: usuarios.invitado,
      instituto: { nombre: institutos.nombre, color: institutos.color, slug: institutos.slug },
    })
    .from(sesiones)
    .innerJoin(usuarios, eq(usuarios.id, sesiones.usuarioId))
    .innerJoin(institutos, eq(institutos.id, sesiones.institutoId))
    .where(and(eq(sesiones.huella, huella(token)), gt(sesiones.vence, new Date())));
  return f ?? null;
}

export async function nuevaSesion(db: Base, institutoId: string, usuarioId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sesiones).values({ huella: huella(token), institutoId, usuarioId, vence: new Date(Date.now() + DIAS * 86_400_000) });
  return `${institutoId}.${token}`;
}

export async function guardarGalleta(valor: string) {
  (await cookies()).set(GALLETA, valor, { httpOnly: true, sameSite: "lax", secure: process.env.HTTPS === "1", path: "/", maxAge: DIAS * 86_400 });
}

export async function cerrarSesion() {
  const jar = await cookies();
  const g = partirGalleta(jar.get(GALLETA)?.value);
  if (g) await conInstituto(g.institutoId, (db) => db.delete(sesiones).where(eq(sesiones.huella, huella(g.token))));
  jar.delete(GALLETA);
}

export const sesionActual = cache(async () => {
  const g = partirGalleta((await cookies()).get(GALLETA)?.value);
  return g ? conInstituto(g.institutoId, (db) => buscarSesion(db, g.token)) : null;
});

export async function exigir(rol: "alumno" | "docente") {
  const s = await sesionActual();
  if (!s) redirect("/entrar");
  if (s.rol !== rol) redirect(s.rol === "docente" ? "/panel" : "/alumno");
  return s;
}

export class Fallo extends Error {
  constructor(public estado: number, mensaje: string, public codigo?: string) { super(mensaje); }
}

/** Para las rutas de la API: valida la sesión y hace la tarea en la misma transacción. */
export async function conSesion<T>(rol: "alumno" | "docente", tarea: (db: Base, s: Sesion) => Promise<T>): Promise<T> {
  const g = partirGalleta((await cookies()).get(GALLETA)?.value);
  if (!g) throw new Fallo(401, "Vuelve a entrar.");
  return conInstituto(g.institutoId, async (db) => {
    const s = await buscarSesion(db, g.token);
    if (!s) throw new Fallo(401, "Vuelve a entrar.");
    if (s.rol !== rol) throw new Fallo(403, "No tienes permiso para esto.");
    return tarea(db, s);
  });
}

export async function responder(tarea: () => Promise<unknown>): Promise<Response> {
  try {
    const r = await tarea();
    return r instanceof Response ? r : Response.json(r, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (e instanceof Fallo) return Response.json({ error: e.message, codigo: e.codigo }, { status: e.estado });
    console.error(e);
    return Response.json({ error: "Algo falló de nuestro lado. Intenta de nuevo." }, { status: 500 });
  }
}
