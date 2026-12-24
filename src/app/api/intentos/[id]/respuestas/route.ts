import { esUuid } from "@/db/cliente";
import { envio, guardar } from "@/servidor/intentos";
import { conSesion, Fallo, responder } from "@/servidor/sesion";

export const PUT = (req: Request, { params }: RouteContext<"/api/intentos/[id]/respuestas">) =>
  responder(async () => {
    const { id } = await params;
    const cuerpo = envio.safeParse(await req.json().catch(() => null));
    if (!esUuid(id) || !cuerpo.success) throw new Fallo(400, "El envío no tiene el formato esperado.");
    return conSesion("alumno", (db, s) => guardar(db, s, id, cuerpo.data.cambios));
  });
