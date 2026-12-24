import { esUuid } from "@/db/cliente";
import { empezar } from "@/servidor/intentos";
import { conSesion, Fallo, responder } from "@/servidor/sesion";

export const POST = (_: Request, { params }: RouteContext<"/api/simulacros/[id]/empezar">) =>
  responder(async () => {
    const { id } = await params;
    if (!esUuid(id)) throw new Fallo(404, "Este simulacro no existe.");
    return conSesion("alumno", (db, s) => empezar(db, s, id));
  });
