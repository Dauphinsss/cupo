import { revalidatePath } from "next/cache";
import { importar, leerTabla, PESO_ARCHIVO, previsualizar } from "@/servidor/banco";
import { conSesion, Fallo, responder, sesionActual } from "@/servidor/sesion";

/**
 * Sin `confirmar` solo revisa. Con `confirmar` vuelve a leer y a validar el archivo entero antes de guardar:
 * lo que mostró la vista previa no se da por bueno.
 */
export const POST = (req: Request) =>
  responder(async () => {
    const s = await sesionActual();
    if (s?.rol !== "docente") throw new Fallo(s ? 403 : 401, s ? "No tienes permiso para esto." : "Vuelve a entrar.");
    if (Number(req.headers.get("content-length") ?? 0) > PESO_ARCHIVO) throw new Fallo(413, "El archivo pesa más de 5 MB.");
    const q = new URL(req.url).searchParams;
    const tabla = await leerTabla(q.get("nombre") ?? "", new Uint8Array(await req.arrayBuffer()));
    if (!q.has("confirmar")) return conSesion("docente", (db) => previsualizar(db, tabla));
    const r = await conSesion("docente", (db, ses) => importar(db, ses, tabla));
    revalidatePath("/panel", "layout");
    return r;
  });
