import type { Metadata } from "next";
import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { conInstituto } from "@/db/cliente";
import { preguntas, usuarios } from "@/db/esquema";
import { numero } from "@/dominio/formato";
import { exigir } from "@/servidor/sesion";
import { resumenSimulacros } from "@/servidor/simulacros";
import s from "./panel.module.css";
import { Simulacro } from "./Simulacro";

export const metadata: Metadata = { title: "Panel del instituto" };

export default async function Inicio() {
  const ses = await exigir("docente");
  const d = await conInstituto(ses.institutoId, async (db) => {
    const sims = await resumenSimulacros(db);
    const [p] = await db.select({ n: count() }).from(preguntas).where(eq(preguntas.activa, true));
    const [a] = await db.select({ n: count() }).from(usuarios).where(and(eq(usuarios.rol, "alumno"), eq(usuarios.invitado, false)));
    return { sims, preguntas: p!.n, alumnos: a!.n };
  });
  const de = (e: string) => d.sims.filter((x) => x.estado === e);
  const proximos = de("proximo").reverse();
  const grupos = [
    { titulo: "Abierto ahora", lista: de("abierto"), vacio: "Ningún simulacro está abierto en este momento." },
    { titulo: "Lo que viene", lista: proximos, vacio: "No hay simulacros programados." },
    { titulo: "Terminados", lista: de("terminado").slice(0, 5), vacio: "Todavía no terminó ningún simulacro." },
  ];
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Simulacros del instituto</h1>
          <p>{numero(d.alumnos)} alumnos y {numero(d.preguntas)} preguntas activas en el banco.</p>
        </div>
        <Link href="/panel/simulacros/nuevo" className="boton">Armar un simulacro</Link>
      </div>
      {grupos.map((g) => (
        <section key={g.titulo} className={s.grupo}>
          <h2>{g.titulo}</h2>
          {g.lista.length ? <ul className={s.lista}>{g.lista.map((x) => <Simulacro key={x.id} x={x} />)}</ul> : <p className="aviso">{g.vacio}</p>}
        </section>
      ))}
    </>
  );
}
