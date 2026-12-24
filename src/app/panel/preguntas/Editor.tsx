"use client";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, useTransition } from "react";
import { aHtml } from "@/dominio/texto";
import type { DatosPregunta, MateriaConteo } from "@/servidor/banco";
import s from "../panel.module.css";
import { archivar, borrar, guardar } from "./acciones";

const LETRAS = "ABCDE";
const NUEVO = "nuevo";

export function Editor({ arbol, id, usos, activa, inicial }: { arbol: MateriaConteo[]; id: string | null; usos: number; activa: boolean; inicial: DatosPregunta }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [nuevo, setNuevo] = useState(arbol.length === 0);
  const [imagen, setImagen] = useState<{ archivo: File; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<string | null>(null);
  const [espera, empezar] = useTransition();
  const archivoRef = useRef<HTMLInputElement>(null);
  const confirma = useRef<HTMLDialogElement>(null);
  const grupo = useId();
  const poner = (c: Partial<DatosPregunta>) => { setD((x) => ({ ...x, ...c })); setListo(null); };
  const opcion = (i: number, v: string) => poner({ opciones: d.opciones.map((o, k) => (k === i ? v : o)) });

  const elegirImagen = (archivo: File | undefined) => {
    if (!archivo) return;
    setError(archivo.size > 2 * 1024 * 1024 ? "La imagen pesa más de 2 MB." : null);
    if (archivo.size > 2 * 1024 * 1024) return;
    if (imagen) URL.revokeObjectURL(imagen.url);
    setImagen({ archivo, url: URL.createObjectURL(archivo) });
    setListo(null);
  };
  const quitarImagen = () => {
    if (imagen) URL.revokeObjectURL(imagen.url);
    setImagen(null);
    if (archivoRef.current) archivoRef.current.value = "";
    poner({ imagenId: null });
  };

  const enviar = () =>
    empezar(async () => {
      setError(null);
      setListo(null);
      try {
        let imagenId = d.imagenId;
        if (imagen) {
          // La imagen se sube recién al guardar: si se arrepiente, no queda nada suelto.
          const r = await fetch("/panel/preguntas/imagen", { method: "POST", headers: { "content-type": "application/octet-stream" }, body: imagen.archivo });
          const j = await r.json();
          if (!r.ok) return setError(j.error);
          imagenId = j.id;
        }
        const r = await guardar(id, { ...d, imagenId, temaId: nuevo ? null : d.temaId });
        if (!r.bien) return setError(r.error);
        if (!id) return router.push(`/panel/preguntas/${r.id}`);
        if (imagen) { URL.revokeObjectURL(imagen.url); setImagen(null); }
        setD((x) => ({ ...x, imagenId }));
        setListo("Cambios guardados.");
        router.refresh();
      } catch {
        setError("No se pudo guardar. Revisa tu conexión e intenta otra vez.");
      }
    });

  const cambiarEstado = () => empezar(async () => { const r = await archivar(id!, !activa); if (r.bien) { setListo(activa ? "Archivada." : "Otra vez activa."); router.refresh(); } else setError(r.error); });
  const eliminar = () => empezar(async () => { const r = await borrar(id!); confirma.current?.close(); if (r.bien) router.push("/panel/preguntas"); else setError(r.error); });

  const foto = imagen?.url ?? (d.imagenId ? `/api/imagenes/${d.imagenId}` : null);
  return (
    <div className={s.editor}>
      <form className="bloque formulario" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
        <div className={s.par}>
          <label className="campo"><span>Tema</span>
            <select value={nuevo ? NUEVO : (d.temaId ?? "")} onChange={(e) => { setNuevo(e.target.value === NUEVO); poner({ temaId: e.target.value === NUEVO ? null : e.target.value || null }); }}>
              <option value="">Elige un tema</option>
              {arbol.map((m) => <optgroup key={m.id} label={m.nombre}>{m.temas.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}</optgroup>)}
              <option value={NUEVO}>Crear un tema nuevo</option>
            </select>
          </label>
          <label className="campo"><span>Código</span><input value={d.codigo} maxLength={30} placeholder="Se pone solo" onChange={(e) => poner({ codigo: e.target.value })} /></label>
        </div>
        {nuevo && (
          <div className={s.par}>
            <label className="campo"><span>Materia</span><input list={`${grupo}-materias`} value={d.materiaNueva} maxLength={60} onChange={(e) => poner({ materiaNueva: e.target.value })} /></label>
            <datalist id={`${grupo}-materias`}>{arbol.map((m) => <option key={m.id} value={m.nombre} />)}</datalist>
            <label className="campo"><span>Tema nuevo</span><input value={d.temaNuevo} maxLength={80} onChange={(e) => poner({ temaNuevo: e.target.value })} /></label>
          </div>
        )}
        <label className="campo"><span>Enunciado</span>
          <textarea value={d.enunciado} onChange={(e) => poner({ enunciado: e.target.value })} />
          <small>Ejemplo: Si $x^2 = 9$, ¿cuánto vale x?</small>
        </label>
        <div className="campo">
          <span id={`${grupo}-img`}>Imagen</span>
          <div className="fila-botones">
            <input ref={archivoRef} type="file" accept="image/png,image/jpeg,image/webp" aria-labelledby={`${grupo}-img`} className={s.archivo} onChange={(e) => elegirImagen(e.target.files?.[0])} />
            {foto && <button type="button" className="boton claro chico" onClick={quitarImagen}>Quitar imagen</button>}
          </div>
          <small>PNG, JPG o WebP, hasta 2 MB. No es obligatoria.</small>
        </div>
        <fieldset className={s.opciones}>
          <legend>Opciones. Marca el círculo de la correcta.</legend>
          {d.opciones.map((o, i) => (
            <div key={i} className={s.opcion}>
              <label className={s.circulo}><input type="radio" name={`${grupo}-correcta`} checked={d.correcta === i} onChange={() => poner({ correcta: i })} /><span aria-hidden="true">{LETRAS[i]}</span><span className="solo-lector">La {LETRAS[i]} es la correcta</span></label>
              <input value={o} aria-label={`Opción ${LETRAS[i]}`} onChange={(e) => opcion(i, e.target.value)} />
              {d.opciones.length > 2 && (
                <button type="button" className={s.quitar} aria-label={`Quitar la opción ${LETRAS[i]}`} onClick={() => poner({ opciones: d.opciones.filter((_, k) => k !== i), correcta: d.correcta === i ? 0 : d.correcta > i ? d.correcta - 1 : d.correcta })}>
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                </button>
              )}
            </div>
          ))}
          {d.opciones.length < 5 && <button type="button" className="boton claro chico" onClick={() => poner({ opciones: [...d.opciones, ""] })}>Agregar opción</button>}
        </fieldset>
        <label className="campo"><span>Explicación</span>
          <textarea value={d.explicacion} onChange={(e) => poner({ explicacion: e.target.value })} />
          <small>El alumno la ve después de entregar, y en su repaso.</small>
        </label>
        {error && <p className="aviso mal" role="alert">{error}</p>}
        {listo && <p className="aviso" role="status">{listo}</p>}
        <div className="fila-botones">
          <button className="boton" disabled={espera}>{espera ? "Guardando" : id ? "Guardar cambios" : "Guardar pregunta"}</button>
          {id && <button type="button" className="boton claro" disabled={espera} onClick={cambiarEstado}>{activa ? "Archivar" : "Volver a usar"}</button>}
          {id && usos === 0 && <button type="button" className="boton claro" disabled={espera} onClick={() => confirma.current?.showModal()}>Borrar</button>}
        </div>
      </form>
      <Vista d={d} foto={foto} />
      <dialog ref={confirma} aria-labelledby={`${grupo}-borrar`}>
        <h2 id={`${grupo}-borrar`}>¿Borrar esta pregunta?</h2>
        <p>No se puede recuperar. Si solo quieres que no salga en exámenes nuevos, archívala.</p>
        <div className="fila-botones">
          <button type="button" className="boton peligro" disabled={espera} onClick={eliminar}>Borrar</button>
          <button type="button" className="boton claro" onClick={() => confirma.current?.close()}>Cancelar</button>
        </div>
      </dialog>
    </div>
  );
}

function Vista({ d, foto }: { d: DatosPregunta; foto: string | null }) {
  const html = useMemo(() => ({ enunciado: aHtml(d.enunciado), opciones: d.opciones.map(aHtml), explicacion: aHtml(d.explicacion) }), [d.enunciado, d.opciones, d.explicacion]);
  return (
    <aside className={s.vista} aria-label="Vista previa">
      <h2>Así la ve el alumno</h2>
      <div className="bloque">
        {d.enunciado ? <div className="enunciado-app" data-vista="enunciado" dangerouslySetInnerHTML={{ __html: html.enunciado }} /> : <p className="suave">Escribe el enunciado y aparece aquí.</p>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {foto && <img src={foto} alt="Imagen de la pregunta" className="figura" />}
        <ol className={s.vistaOpciones}>
          {html.opciones.map((o, i) => (
            <li key={i} data-correcta={i === d.correcta}><i>{LETRAS[i]}</i><span dangerouslySetInnerHTML={{ __html: o }} /></li>
          ))}
        </ol>
      </div>
      {d.explicacion && <div className={s.vistaExplicacion}><h3>Explicación</h3><p dangerouslySetInnerHTML={{ __html: html.explicacion }} /></div>}
    </aside>
  );
}
