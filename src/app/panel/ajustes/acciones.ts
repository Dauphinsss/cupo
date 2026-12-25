"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { institutos } from "@/db/esquema";
import { enAccion } from "@/servidor/banco";
import { conSesion } from "@/servidor/sesion";
import { contraste, MINIMO } from "./contraste";

const datos = z.object({
  nombre: z.string().trim().min(3, "El nombre necesita al menos 3 letras.").max(60, "El nombre admite hasta 60 letras."),
  color: z.string().toLowerCase().regex(/^#[0-9a-f]{6}$/, "Ese código no está completo. Es como este: #5b3fc4.").refine((c) => contraste(c) >= MINIMO, "Con ese color no se lee bien el nombre. Elige uno más oscuro o más claro."),
});

export async function guardar(d: { nombre: string; color: string }) {
  return enAccion(async () => {
    const v = datos.parse(d);
    await conSesion("docente", (db, s) => db.update(institutos).set(v).where(eq(institutos.id, s.institutoId)));
    revalidatePath("/", "layout");
    return {};
  });
}
