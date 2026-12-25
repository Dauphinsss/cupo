"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { conInstituto, esUuid } from "@/db/cliente";
import { sesiones, usuarios } from "@/db/esquema";
import { apodoAlAzar } from "@/dominio/apodos";
import { cifrarClave } from "@/servidor/claves";
import { exigir } from "@/servidor/sesion";

export type Respuesta = { bien: boolean; mensaje: string } | null;

const claveMala = (c: string) => (c.length < 8 ? "La clave debe tener al menos 8 letras o números." : c.length > 200 ? "La clave es demasiado larga." : null);

export async function crearAlumno(_: Respuesta, datos: FormData): Promise<Respuesta> {
  const s = await exigir("docente");
  const nombre = String(datos.get("nombre") ?? "").trim().replace(/\s+/g, " ");
  const usuario = String(datos.get("usuario") ?? "").trim().toLowerCase();
  const clave = String(datos.get("clave") ?? "");
  if (nombre.length < 3 || nombre.length > 80) return { bien: false, mensaje: "Escribe el nombre completo del alumno." };
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario) || usuario.startsWith("invitado-")) return { bien: false, mensaje: "El usuario lleva de 3 a 30 letras sin tilde, números, puntos o guiones." };
  const mala = claveMala(clave);
  if (mala) return { bien: false, mensaje: mala };
  const hash = await cifrarClave(clave);
  const creado = await conInstituto(s.institutoId, (db) =>
    db.insert(usuarios).values({ institutoId: s.institutoId, rol: "alumno", usuario, nombre, apodo: apodoAlAzar(), clave: hash }).onConflictDoNothing({ target: [usuarios.institutoId, usuarios.usuario] }).returning({ id: usuarios.id }),
  );
  if (!creado.length) return { bien: false, mensaje: `Ya hay alguien con el usuario «${usuario}».` };
  revalidatePath("/panel/alumnos");
  return { bien: true, mensaje: `Listo. ${nombre} ya puede entrar con el usuario «${usuario}».` };
}

/** Al cambiar la clave se cierran las sesiones abiertas de ese alumno. */
export async function cambiarClave(alumnoId: string, _: Respuesta, datos: FormData): Promise<Respuesta> {
  const s = await exigir("docente");
  const clave = String(datos.get("clave") ?? "");
  const mala = claveMala(clave);
  if (mala) return { bien: false, mensaje: mala };
  if (!esUuid(alumnoId)) return { bien: false, mensaje: "Ese alumno no existe." };
  const hash = await cifrarClave(clave);
  const cambiado = await conInstituto(s.institutoId, async (db) => {
    const r = await db.update(usuarios).set({ clave: hash }).where(and(eq(usuarios.id, alumnoId), eq(usuarios.rol, "alumno"), eq(usuarios.invitado, false))).returning({ id: usuarios.id });
    if (r.length) await db.delete(sesiones).where(eq(sesiones.usuarioId, alumnoId));
    return r.length > 0;
  });
  return cambiado ? { bien: true, mensaje: "Clave cambiada. Tendrá que volver a entrar." } : { bien: false, mensaje: "Ese alumno no existe." };
}
