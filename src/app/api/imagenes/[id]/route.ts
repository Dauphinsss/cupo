import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { conInstituto, esUuid } from "@/db/cliente";
import { imagenes } from "@/db/esquema";
import { buscarSesion, Fallo, partirGalleta, responder } from "@/servidor/sesion";

export const GET = (_: Request, { params }: RouteContext<"/api/imagenes/[id]">) =>
  responder(async () => {
    const { id } = await params;
    const g = partirGalleta((await cookies()).get("cupo_sesion")?.value);
    if (!g || !esUuid(id)) throw new Fallo(404, "No existe.");
    const img = await conInstituto(g.institutoId, async (db) => ((await buscarSesion(db, g.token)) ? (await db.select().from(imagenes).where(eq(imagenes.id, id)))[0] : undefined));
    if (!img) throw new Fallo(404, "No existe.");
    return new Response(new Uint8Array(img.bytes), {
      headers: { "content-type": img.tipo, "cache-control": "private, max-age=31536000, immutable", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox", "x-content-type-options": "nosniff" },
    });
  });
