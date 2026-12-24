import { cookies } from "next/headers";
import { copiaDe, paseValido } from "@/servidor/contenido";
import { Fallo, partirGalleta, responder } from "@/servidor/sesion";

/** No toca la base: el pase firmado ya prueba que el alumno empezó este simulacro. */
export const GET = (req: Request, { params }: RouteContext<"/api/simulacros/[id]/contenido">) =>
  responder(async () => {
    const { id } = await params;
    const q = new URL(req.url).searchParams;
    const version = Number(q.get("v"));
    const g = partirGalleta((await cookies()).get("cupo_sesion")?.value);
    if (!g || !Number.isInteger(version) || !paseValido(g.institutoId, id, version, q.get("pase") ?? "")) throw new Fallo(403, "Vuelve a abrir el examen.");
    const c = await copiaDe(g.institutoId, id, version);
    const gz = req.headers.get("accept-encoding")?.includes("gzip");
    return new Response(gz ? new Uint8Array(c.gz) : c.json, {
      headers: { "content-type": "application/json", "cache-control": "private, max-age=86400, immutable", ...(gz ? { "content-encoding": "gzip" } : {}) },
    });
  });
