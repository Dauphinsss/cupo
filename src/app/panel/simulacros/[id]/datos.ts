import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { conInstituto, esUuid } from "@/db/cliente";
import { simulacroDe } from "@/servidor/sala";
import { exigir } from "@/servidor/sesion";

/** El layout y la página piden lo mismo: se consulta una sola vez por visita. */
export const abrirSimulacro = cache(async (id: string) => {
  const sesion = await exigir("docente");
  const sim = esUuid(id) ? await conInstituto(sesion.institutoId, (db) => simulacroDe(db, id)) : null;
  if (!sim) notFound();
  return { sesion, sim };
});
