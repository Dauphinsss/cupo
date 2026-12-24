import type { Metadata } from "next";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { exigir } from "@/servidor/sesion";
import { type Estado, resumenSimulacros } from "@/servidor/simulacros";
import s from "../panel.module.css";
import { Simulacro } from "../Simulacro";

export const metadata: Metadata = { title: "Simulacros" };

const GRUPOS: [Estado, string][] = [["abierto", "Abiertos"], ["proximo", "Programados"], ["practica", "De práctica"], ["terminado", "Terminados"]];

export default async function Simulacros() {
  const ses = await exigir("docente");
  const sims = await conInstituto(ses.institutoId, (db) => resumenSimulacros(db));
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Simulacros</h1>
          <p>Los programados se rinden una sola vez, en la fecha que elijas. Los de práctica están siempre abiertos.</p>
        </div>
        <div className="fila-botones">
          <Link href="/panel/facultades" className="boton claro">Formatos por facultad</Link>
          <Link href="/panel/simulacros/nuevo" className="boton">Armar un simulacro</Link>
        </div>
      </div>
      {sims.length === 0 && <p className="aviso">Todavía no hay simulacros. Arma el primero.</p>}
      {GRUPOS.map(([estado, titulo]) => {
        const lista = sims.filter((x) => x.estado === estado);
        if (estado === "proximo") lista.reverse();
        return lista.length > 0 && (
          <section key={estado} className={s.grupo}>
            <h2>{titulo}</h2>
            <ul className={s.lista}>{lista.map((x) => <Simulacro key={x.id} x={x} />)}</ul>
          </section>
        );
      })}
    </>
  );
}
