import type { Metadata } from "next";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { fechaLarga, plural } from "@/dominio/formato";
import { agendaDe, porRepasar } from "@/servidor/repaso";
import { exigir } from "@/servidor/sesion";
import { Tanda } from "./Tanda";
import s from "./repaso.module.css";

export const metadata: Metadata = { title: "Repaso" };

export default async function Repaso({ searchParams }: PageProps<"/repaso">) {
  const ses = await exigir("alumno");
  const adelantar = (await searchParams).adelantar === "1";
  const { agenda, lista } = await conInstituto(ses.institutoId, async (db) => ({
    agenda: await agendaDe(db, ses.usuarioId),
    lista: await porRepasar(db, ses.usuarioId, adelantar),
  }));
  if (lista.length) return <Tanda key={`${adelantar}${lista[0]!.id}`} preguntas={lista} adelantada={adelantar} />;
  return (
    <div className={s.vacio}>
      <h1>{agenda.total ? "Por hoy no toca nada" : "Todavía no hay nada que repasar"}</h1>
      {agenda.proxima ? (
        <>
          <p>Tienes {plural(agenda.total, "pregunta", "preguntas")} en tu repaso. La próxima toca el <strong>{fechaLarga(agenda.proxima)}</strong>.</p>
          <div className="fila-botones"><Link className="boton" href="/repaso?adelantar=1">Practicar ahora</Link><Link className="boton claro" href="/alumno">Mis simulacros</Link></div>
        </>
      ) : (
        <>
          <p>Rinde un simulacro. Las preguntas que falles aparecerán aquí al día siguiente, y volverán hasta que las sepas.</p>
          <Link className="boton" href="/alumno">Elegir un simulacro</Link>
        </>
      )}
    </div>
  );
}
