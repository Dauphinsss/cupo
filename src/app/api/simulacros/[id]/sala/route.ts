import { esUuid } from "@/db/cliente";
import { mirarSala, simulacroDe } from "@/servidor/sala";
import { conSesion, Fallo, responder } from "@/servidor/sesion";

export const dynamic = "force-dynamic";

/** Cada tanto se corta y el navegador vuelve solo: así se revisa de nuevo que la sesión siga valiendo. */
const DURACION_MS = 15 * 60_000;

export const GET = (req: Request, { params }: RouteContext<"/api/simulacros/[id]/sala">) =>
  responder(async () => {
    const { id } = await params;
    if (!esUuid(id)) throw new Fallo(404, "Este simulacro no existe.");
    const { sim, institutoId } = await conSesion("docente", async (db, s) => ({ sim: await simulacroDe(db, id), institutoId: s.institutoId }));
    if (!sim) throw new Fallo(404, "Este simulacro no existe.");

    const texto = new TextEncoder();
    let soltar = () => {};
    const flujo = new ReadableStream<Uint8Array>({
      start(c) {
        let abierto = true;
        const cerrar = () => {
          if (!abierto) return;
          abierto = false;
          clearTimeout(fin);
          dejar();
          try { c.close(); } catch { /* el navegador ya se había ido */ }
        };
        soltar = cerrar;
        const fin = setTimeout(cerrar, DURACION_MS);
        c.enqueue(texto.encode("retry: 2000\n\n"));
        const dejar = mirarSala(institutoId, sim, ({ tipo, datos }) => {
          if (!abierto) return;
          // Si el que mira no alcanza a leer, se corta: al volver recibe la foto completa.
          if ((c.desiredSize ?? 0) < -200) return cerrar();
          c.enqueue(texto.encode(`event: ${tipo}\ndata: ${JSON.stringify(datos)}\n\n`));
        });
        if (req.signal.aborted) cerrar();
        else req.signal.addEventListener("abort", cerrar, { once: true });
      },
      cancel: () => soltar(),
    });
    return new Response(flujo, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } });
  });
