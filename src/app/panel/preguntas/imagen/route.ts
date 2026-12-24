import { guardarImagen, PESO_MAXIMO } from "@/servidor/banco";
import { conSesion, Fallo, responder } from "@/servidor/sesion";

/** Va por una ruta y no por una acción de servidor, porque las acciones admiten hasta 1 MB. */
export const POST = (req: Request) =>
  responder(async () => {
    if (Number(req.headers.get("content-length") ?? 0) > PESO_MAXIMO) throw new Fallo(413, "La imagen pesa más de 2 MB.");
    const bytes = new Uint8Array(await req.arrayBuffer());
    return { id: await conSesion("docente", (db, s) => guardarImagen(db, s, bytes)) };
  });
