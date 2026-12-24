"use server";

import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conInstituto, publico } from "@/db/cliente";
import { institutos, usuarios } from "@/db/esquema";
import { apodoAlAzar } from "@/dominio/apodos";
import { claveCorrecta } from "@/servidor/claves";
import { cerrarSesion, conSesion, guardarGalleta, nuevaSesion } from "@/servidor/sesion";

const DEMO = process.env.DEMO !== "0";
const intentosFallidos = new Map<string, { n: number; hasta: number }>();

const institutoDe = async (slug: string) => (await publico.select().from(institutos).where(eq(institutos.slug, slug)))[0];

export async function entrar(_: string | null, datos: FormData): Promise<string | null> {
  const slug = String(datos.get("instituto") ?? "");
  const usuario = String(datos.get("usuario") ?? "").trim().toLowerCase();
  const clave = String(datos.get("clave") ?? "");
  if (!usuario || !clave || clave.length > 200) return "Escribe tu usuario y tu clave.";
  const llave = `${slug}/${usuario}`;
  const f = intentosFallidos.get(llave);
  if (f && f.n >= 8 && f.hasta > Date.now()) return "Demasiados intentos. Espera 5 minutos y prueba otra vez.";
  const ins = await institutoDe(slug);
  const galleta = ins && (await conInstituto(ins.id, async (db) => {
    const [u] = await db.select().from(usuarios).where(and(eq(usuarios.usuario, usuario), eq(usuarios.invitado, false)));
    if (!(await claveCorrecta(clave, u?.clave ?? null))) return null;
    return { valor: await nuevaSesion(db, ins.id, u!.id), rol: u!.rol };
  }));
  if (!galleta) {
    if (intentosFallidos.size > 5000) intentosFallidos.clear();
    intentosFallidos.set(llave, { n: (f && f.hasta > Date.now() ? f.n : 0) + 1, hasta: Date.now() + 5 * 60_000 });
    return "El usuario o la clave no coinciden con ese instituto.";
  }
  intentosFallidos.delete(llave);
  await guardarGalleta(galleta.valor);
  redirect(galleta.rol === "docente" ? "/panel" : "/alumno");
}

/** Crea un alumno pasajero para probar sin registrarse. Se borra a los dos días. */
export async function probarComoAlumno() {
  if (!DEMO) redirect("/entrar");
  const ins = await institutoDe("jacaranda");
  if (!ins) redirect("/entrar");
  await guardarGalleta(await conInstituto(ins.id, async (db) => {
    const apodo = apodoAlAzar();
    const [u] = await db.insert(usuarios).values({ institutoId: ins.id, rol: "alumno", usuario: `invitado-${randomBytes(6).toString("hex")}`, nombre: "Invitado", apodo, invitado: true }).returning();
    return nuevaSesion(db, ins.id, u!.id);
  }));
  redirect("/alumno");
}

export async function probarComoDocente() {
  if (!DEMO) redirect("/entrar");
  const ins = await institutoDe("jacaranda");
  if (!ins) redirect("/entrar");
  await guardarGalleta(await conInstituto(ins.id, async (db) => {
    const [u] = await db.select().from(usuarios).where(eq(usuarios.usuario, "docente"));
    return nuevaSesion(db, ins.id, u!.id);
  }));
  redirect("/panel");
}

export async function salir() {
  await cerrarSesion();
  redirect("/entrar");
}

export async function cambiarApodo(_: string | null, datos: FormData): Promise<string | null> {
  const apodo = String(datos.get("apodo") ?? "").trim().replace(/\s+/g, " ");
  if (apodo.length < 3 || apodo.length > 24) return "El apodo debe tener entre 3 y 24 letras.";
  if (!/^[\p{L}\p{N} ._-]+$/u.test(apodo)) return "Usa solo letras, números, espacios y guiones.";
  const r = await conSesion("alumno", async (db, s) => {
    if (s.nombre.toLowerCase().split(" ").some((p) => p.length > 2 && apodo.toLowerCase().includes(p))) return "Mejor que no se parezca a tu nombre: el ranking lo ven todos.";
    await db.update(usuarios).set({ apodo }).where(eq(usuarios.id, s.usuarioId));
    return null;
  });
  if (!r) revalidatePath("/alumno");
  return r ?? "Listo, ya aparece en el ranking.";
}
