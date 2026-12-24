import type { Metadata } from "next";
import Link from "next/link";
import { conInstituto, esUuid } from "@/db/cliente";
import { plural } from "@/dominio/formato";
import { arbolDeTemas, listarPreguntas } from "@/servidor/banco";
import { exigir } from "@/servidor/sesion";
import { Texto } from "@/ui/Texto";
import s from "../panel.module.css";
import { Filtros } from "./Filtros";

export const metadata: Metadata = { title: "Banco de preguntas" };

const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function Preguntas({ searchParams }: PageProps<"/panel/preguntas">) {
  const ses = await exigir("docente");
  const p = await searchParams;
  const f = { q: uno(p.q), materia: esUuid(p.materia) ? p.materia : "", tema: esUuid(p.tema) ? p.tema : "", archivadas: p.archivadas === "1" };
  const { arbol, r } = await conInstituto(ses.institutoId, async (db) => ({ arbol: await arbolDeTemas(db), r: await listarPreguntas(db, { ...f, pagina: Number(uno(p.pagina)) }) }));
  const enlace = (pagina: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: f.q, materia: f.materia, tema: f.tema, archivadas: f.archivadas ? "1" : "", pagina: pagina > 1 ? String(pagina) : "" })) if (v) q.set(k, v);
    return `/panel/preguntas${q.size ? `?${q}` : ""}`;
  };
  return (
    <>
      <div className="entrada">
        <div>
          <h1>Banco de preguntas</h1>
          <p>Los simulacros sortean sus preguntas de aquí. Las archivadas no entran en exámenes nuevos.</p>
        </div>
        <div className="fila-botones">
          <Link href="/panel/importar" className="boton claro">Importar desde Excel</Link>
          <Link href="/panel/preguntas/nueva" className="boton">Escribir una pregunta</Link>
        </div>
      </div>
      <Filtros key={JSON.stringify(f)} arbol={arbol} {...f} />
      <section className={s.grupo} aria-label="Resultados">
        <p role="status">{r.total ? plural(r.total, "pregunta", "preguntas") : "Ninguna pregunta coincide. Prueba con otra palabra o quita un filtro."}</p>
        <ul className={s.preguntas}>
          {r.filas.map((x) => (
            <li key={x.id}>
              <Link href={`/panel/preguntas/${x.id}`} prefetch={false}>
                <span className={s.codigo}>{x.codigo}</span>
                <span className={s.preguntaTexto}>
                  <Texto>{x.enunciado}</Texto>
                  <span className="suave">{x.materia}, {x.tema}{x.imagenId ? ". Tiene imagen" : ""}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {r.paginas > 1 && (
          <nav className={s.paginas} aria-label="Páginas">
            {r.pagina > 1 ? <Link className="boton claro chico" href={enlace(r.pagina - 1)}>Anterior</Link> : <span />}
            <span>Página {r.pagina} de {r.paginas}</span>
            {r.pagina < r.paginas ? <Link className="boton claro chico" href={enlace(r.pagina + 1)}>Siguiente</Link> : <span />}
          </nav>
        )}
      </section>
    </>
  );
}
