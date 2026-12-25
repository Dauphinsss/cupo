import type { Metadata } from "next";
import { and, count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { conInstituto, esUuid } from "@/db/cliente";
import { intentos, simulacroPreguntas, simulacros } from "@/db/esquema";
import { momentoDe } from "@/dominio/reloj";
import { exigir } from "@/servidor/sesion";
import { estiloMarca } from "@/ui/Marco";
import { Examen } from "./Examen";
import s from "./examen.module.css";

export const metadata: Metadata = { title: "Simulacro" };

export default async function Rendir({ params }: PageProps<"/rendir/[id]">) {
  const ses = await exigir("alumno");
  const { id } = await params;
  if (!esUuid(id)) notFound();
  const ahora = new Date();
  const d = await conInstituto(ses.institutoId, async (db) => {
    const [sim] = await db.select().from(simulacros).where(eq(simulacros.id, id));
    if (!sim) return null;
    const [n] = await db.select({ n: count() }).from(simulacroPreguntas).where(eq(simulacroPreguntas.simulacroId, id));
    const [ultimo] = await db.select().from(intentos).where(and(eq(intentos.simulacroId, id), eq(intentos.alumnoId, ses.usuarioId))).orderBy(desc(intentos.numero)).limit(1);
    return { sim, n: n!.n, ultimo };
  });
  if (!d) notFound();
  const { sim, ultimo } = d;
  if (ultimo?.entregado && sim.modo === "programado") redirect(`/resultado/${ultimo.id}`);
  const enCurso = !!ultimo && !ultimo.entregado && momentoDe(ahora, ultimo.limite) !== "cerrado";
  const cerrado = !enCurso && !!sim.cierra && sim.cierra <= ahora;

  return (
    <div className={s.pantalla} style={estiloMarca(ses.instituto.color)}>
      {cerrado ? (
        <main className={s.puerta}>
          <h1>{sim.titulo}</h1>
          <p>Este simulacro ya cerró.</p>
          <Link className="boton" href="/alumno">Ver otros simulacros</Link>
        </main>
      ) : (
        <Examen
          id={sim.id}
          titulo={sim.titulo}
          cuantas={d.n}
          minutos={sim.minutos}
          resta={sim.puntosIncorrecta}
          unaVez={sim.modo === "programado"}
          abre={sim.abre.getTime()}
          cierra={sim.cierra?.getTime() ?? null}
          ahora={ahora.getTime()}
          enCurso={enCurso}
        />
      )}
    </div>
  );
}
