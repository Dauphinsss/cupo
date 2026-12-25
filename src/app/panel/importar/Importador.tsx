"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { plural } from "@/dominio/formato";
import { aHtml } from "@/dominio/texto";
import type { Previa } from "@/servidor/banco";
import s from "../panel.module.css";

const PASO = 100;

export function Importador() {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState<Previa | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [espera, setEspera] = useState<"leyendo" | "guardando" | null>(null);
  const [hecho, setHecho] = useState<{ importadas: number; conErrores: number } | null>(null);
  const [soloMalas, setSoloMalas] = useState(false);
  const [cuantas, setCuantas] = useState(PASO);
  const [encima, setEncima] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);

  const enviar = async (f: File, confirmar: boolean) => {
    setError(null);
    setEspera(confirmar ? "guardando" : "leyendo");
    try {
      const r = await fetch(`/panel/importar/archivo?nombre=${encodeURIComponent(f.name)}${confirmar ? "&confirmar=1" : ""}`, { method: "POST", headers: { "content-type": "application/octet-stream" }, body: f });
      const j = await r.json();
      if (!r.ok) return setError(j.error);
      if (confirmar) { setHecho(j); setPrevia(null); setArchivo(null); }
      else if (j.error) setError(j.error);
      else { setPrevia(j); setSoloMalas(false); setCuantas(PASO); }
    } catch {
      setError("No se pudo leer el archivo. Revisa tu internet y vuelve a elegirlo.");
    } finally {
      setEspera(null);
      if (entrada.current) entrada.current.value = "";
    }
  };
  const elegir = (f: File | undefined) => {
    if (!f) return;
    setArchivo(f);
    setPrevia(null);
    setHecho(null);
    void enviar(f, false);
  };

  const malas = previa?.filas.filter((f) => f.errores.length).length ?? 0;
  const buenas = (previa?.filas.length ?? 0) - malas;
  const visibles = useMemo(() => previa?.filas.filter((f) => !soloMalas || f.errores.length) ?? [], [previa, soloMalas]);

  return (
    <>
      <label className={s.soltar} data-encima={encima} onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={(e) => { e.preventDefault(); setEncima(false); elegir(e.dataTransfer.files[0]); }}>
        <input ref={entrada} type="file" accept=".xlsx,.csv,.txt" className="solo-lector" onChange={(e) => elegir(e.target.files?.[0])} />
        <span className={s.soltarFila} aria-hidden="true">{[..."ABCDE"].map((l) => <i key={l}>{l}</i>)}</span>
        <strong>{espera === "leyendo" ? "Revisando el archivo" : archivo ? archivo.name : "Elige un archivo o arrástralo aquí"}</strong>
        <span>{archivo && !espera ? "Toca para elegir otro" : "Un archivo de Excel, hasta 2.000 preguntas"}</span>
      </label>
      {error && <p className="aviso mal" role="alert">{error}</p>}
      {hecho && (
        <div className="aviso" role="status">
          <p>Se {hecho.importadas === 1 ? "guardó 1 pregunta" : `guardaron ${plural(hecho.importadas, "", "preguntas")}`} en el banco.{hecho.conErrores > 0 && ` ${hecho.conErrores === 1 ? "Quedó 1 fila" : `Quedaron ${hecho.conErrores} filas`} sin importar.`}</p>
          <Link href="/panel/preguntas">Ver el banco</Link>
        </div>
      )}
      {previa && (
        <section className={s.grupo}>
          <div className={s.previaCabeza}>
            <h2>{buenas === 1 ? "1 fila lista" : `${buenas} filas listas`}{malas > 0 && `, ${malas} con errores`}</h2>
            <button className="boton" disabled={!buenas || espera !== null} onClick={() => archivo && void enviar(archivo, true)}>
              {espera === "guardando" ? "Importando" : buenas ? `Importar ${plural(buenas, "pregunta", "preguntas")}` : "Nada para importar"}
            </button>
          </div>
          {(previa.materiasNuevas.length > 0 || previa.temasNuevos.length > 0) && (
            <div className="aviso ojo">
              {previa.materiasNuevas.length > 0 && <p>Se {previa.materiasNuevas.length === 1 ? "creará la materia" : "crearán las materias"} {previa.materiasNuevas.join(", ")}.</p>}
              {previa.temasNuevos.length > 0 && <p>Se {previa.temasNuevos.length === 1 ? "creará el tema" : "crearán los temas"} {previa.temasNuevos.join("; ")}.</p>}
              <p className={s.normal}>Si es un error de escritura, corrígelo en el archivo antes de importar.</p>
            </div>
          )}
          {malas > 0 && (
            <div className="pestanas">
              <button type="button" aria-pressed={!soloMalas} onClick={() => setSoloMalas(false)}>Todas</button>
              <button type="button" aria-pressed={soloMalas} onClick={() => setSoloMalas(true)}>Con errores</button>
            </div>
          )}
          <ul className={s.previa}>
            {visibles.slice(0, cuantas).map((f) => (
              <li key={f.fila} data-mal={f.errores.length > 0}>
                <span className={s.previaFila}>Fila {f.fila}</span>
                <div>
                  {f.datos ? (
                    <>
                      <p dangerouslySetInnerHTML={{ __html: aHtml(f.datos.enunciado) }} />
                      <p className="suave">{f.datos.materia}, {f.datos.tema}. Correcta: {"ABCDE"[f.datos.correcta]}, <span dangerouslySetInnerHTML={{ __html: aHtml(f.datos.opciones[f.datos.correcta]!) }} /></p>
                    </>
                  ) : (
                    <>
                      <p>{f.resumen || "Sin enunciado"}</p>
                      <ul className={s.errores}>{f.errores.map((e) => <li key={e}>{e}</li>)}</ul>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {visibles.length > cuantas && <button className="boton claro" onClick={() => setCuantas((n) => n + PASO)}>Mostrar más filas</button>}
        </section>
      )}
    </>
  );
}
