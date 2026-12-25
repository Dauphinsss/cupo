import type { Metadata } from "next";
import { and, count, eq } from "drizzle-orm";
import Link from "next/link";
import { conInstituto } from "@/db/cliente";
import { preguntas, usuarios } from "@/db/esquema";
import { fechaLarga, numero, plural } from "@/dominio/formato";
import { exigir } from "@/servidor/sesion";
import { resumenSimulacros } from "@/servidor/simulacros";
import { Icono } from "@/ui/Iconos";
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
  const [ahora, ...otros] = de("abierto");
  const proximos = de("proximo").reverse();
  const terminados = de("terminado").slice(0, 4);
  const sigue = ahora ?? proximos[0];

  const accesos = [
    { a: "/panel/simulacros/nuevo", icono: "simulacros", titulo: "Armar un simulacro", texto: "Elige la facultad y Cupo sortea las preguntas" },
    { a: "/panel/preguntas", icono: "preguntas", titulo: plural(d.preguntas, "pregunta", "preguntas"), texto: "Escribe una nueva o impórtalas desde Excel" },
    { a: "/panel/alumnos", icono: "alumnos", titulo: plural(d.alumnos, "alumno", "alumnos"), texto: "Dales de alta y mira qué les cuesta más" },
  ] as const;

  return (
    <>
      <h1 className="solo-lector">Inicio de {ses.instituto.nombre}</h1>
      <div className={s.tablero}>
        <section className={s.ahora} aria-label={ahora ? "Abierto ahora" : "Lo que sigue"}>
          {sigue ? (
            <>
              <p>{ahora ? "Abierto ahora" : "Lo que sigue"}</p>
              <h2>{sigue.titulo}</h2>
              <p>{ahora ? (sigue.cierra ? `Cierra el ${fechaLarga(sigue.cierra)}` : "Sin fecha de cierre") : `Abre el ${fechaLarga(sigue.abre)}`}</p>
              {ahora && (
                <dl>
                  <div><dt>Rindiendo</dt><dd className="cifra-grande">{numero(ahora.rindiendo)}</dd></div>
                  <div><dt>Entregados</dt><dd className="cifra-grande">{numero(ahora.entregados)}</dd></div>
                </dl>
              )}
              <Link className="boton lapiz" href={`/panel/simulacros/${sigue.id}`}>{ahora ? "Ver la sala en vivo" : "Ver el simulacro"}</Link>
            </>
          ) : (
            <>
              <h2>Arma tu primer simulacro</h2>
              <p>Los formatos de cada facultad ya vienen cargados. Eliges uno, la fecha, y Cupo sortea las preguntas.</p>
              <Link className="boton lapiz" href="/panel/simulacros/nuevo">Empezar</Link>
            </>
          )}
        </section>
        <nav className={s.accesos} aria-label="Accesos rápidos">
          {accesos.map((x) => <Link key={x.a} href={x.a}><Icono de={x.icono} /><span><strong>{x.titulo}</strong>{x.texto}</span></Link>)}
        </nav>
      </div>
      {otros.length > 0 && <Grupo titulo="También abiertos" lista={otros} />}
      <div className={s.columnas}>
        <Grupo titulo="Lo que viene" lista={ahora ? proximos : proximos.slice(1)} vacio="No hay más simulacros programados." />
        <Grupo titulo="Terminados" lista={terminados} vacio="Todavía no terminó ningún simulacro." />
      </div>
    </>
  );
}

function Grupo({ titulo, lista, vacio }: { titulo: string; lista: Parameters<typeof Simulacro>[0]["x"][]; vacio?: string }) {
  return (
    <section className={s.grupo}>
      <h2>{titulo}</h2>
      {lista.length ? <ul className={s.lista}>{lista.map((x) => <Simulacro key={x.id} x={x} />)}</ul> : <p className="aviso">{vacio}</p>}
    </section>
  );
}
