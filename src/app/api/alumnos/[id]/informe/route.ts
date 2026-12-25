import { esUuid } from "@/db/cliente";
import { fichaDe } from "@/servidor/alumnos";
import { informePdf } from "@/servidor/informe";
import { conSesion, Fallo, responder } from "@/servidor/sesion";

export const GET = (_: Request, { params }: RouteContext<"/api/alumnos/[id]/informe">) =>
  responder(async () => {
    const { id } = await params;
    if (!esUuid(id)) throw new Fallo(404, "Ese alumno no existe.");
    const { ficha, instituto } = await conSesion("docente", async (db, s) => ({ ficha: await fichaDe(db, id), instituto: s.instituto }));
    if (!ficha) throw new Fallo(404, "Ese alumno no existe.");
    if (!ficha.intentos.length) throw new Fallo(409, "Todavía no entregó ningún simulacro.");
    // La conexión a la base ya se devolvió: armar el PDF no la ocupa.
    const pdf = await informePdf(ficha, instituto);
    const nombre = `Informe de ${ficha.alumno.nombre}.pdf`;
    return new Response(new Uint8Array(pdf), {
      headers: { "content-type": "application/pdf", "cache-control": "no-store", "content-disposition": `attachment; filename="${nombre.normalize("NFD").replace(/[^\x20-\x7e]|"/g, "")}"; filename*=UTF-8''${encodeURIComponent(nombre)}` },
    });
  });
