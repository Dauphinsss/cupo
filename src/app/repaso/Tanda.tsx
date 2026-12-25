"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { fechaCorta, plural } from "@/dominio/formato";
import { Burbuja } from "@/portada/Burbuja";
import type { Correccion, PreguntaRepaso } from "@/servidor/repaso";
import { contestar } from "./acciones";
import s from "./repaso.module.css";

export function Tanda({ preguntas, adelantada }: { preguntas: PreguntaRepaso[]; adelantada: boolean }) {
  // Se fija la tanda del comienzo: la página puede refrescarse mientras el alumno contesta.
  const [tanda] = useState(preguntas);
  const [n, setN] = useState(0);
  const [elegida, setElegida] = useState<number | null>(null);
  const [fin, setFin] = useState<Correccion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState<boolean[]>([]);
  const siguiente = useRef<HTMLButtonElement>(null);
  const p = tanda[n];

  const elegir = async (indice: number) => {
    if (!p || elegida !== null) return;
    setElegida(indice);
    setError(null);
    try {
      const r = await contestar(p.id, indice);
      if ("error" in r) throw new Error(r.error);
      setFin(r);
      setAciertos((a) => [...a, r.acierto]);
    } catch (e) {
      setElegida(null);
      setError(e instanceof Error && !/fetch/i.test(e.message) ? e.message : "No hay conexión. Prueba otra vez cuando vuelva.");
    }
  };
  useEffect(() => { if (fin) siguiente.current?.focus({ preventScroll: true }); }, [fin]);
  const avanzar = () => { setN(n + 1); setElegida(null); setFin(null); };

  if (!p) {
    const bien = aciertos.filter(Boolean).length;
    return (
      <div className={s.vacio}>
        <div className={s.avance} aria-hidden="true">{aciertos.map((a, i) => <i key={i} data-bien={a} />)}</div>
        <h1>{bien === tanda.length ? "Las sabes todas" : `${bien} de ${tanda.length} bien`}</h1>
        <p>{adelantada ? "Practicaste antes de tiempo. Igual te las preguntaremos en su fecha." : bien === tanda.length ? "Cada una volverá más adelante, para que no se te olvide." : `${plural(tanda.length - bien, "pregunta vuelve", "preguntas vuelven")} mañana. Las demás, más adelante.`}</p>
        <div className="fila-botones"><Link className="boton" href="/alumno">Mis simulacros</Link>{/* Recarga completa: puede quedar otra tanda. */}<a className="boton claro" href="/repaso">Ver si quedan más</a></div>
      </div>
    );
  }
  return (
    <section className={s.tarjeta} aria-label="Repaso">
      <div className={s.avance} role="img" aria-label={`Pregunta ${n + 1} de ${tanda.length}`}>{tanda.map((q, i) => <i key={q.id} data-bien={aciertos[i]} data-actual={i === n} />)}</div>
      <div className="bloque">
        <h1>{p.materia}<small>{p.tema}</small></h1>
        <div className={`enunciado-app ${s.enunciado}`} dangerouslySetInnerHTML={{ __html: p.html }} />
        {p.imagen && (
          <img className="figura" src={p.imagen} alt="Figura de la pregunta" />
        )}
        <ul className={s.opciones}>
          {p.opciones.map((o, k) => {
            const correcta = fin?.correcta === o.indice, suya = elegida === o.indice;
            return (
              <li key={o.indice}>
                <button type="button" disabled={elegida !== null} aria-pressed={suya} data-correcta={correcta} data-mal={!!fin && suya && !correcta} onClick={() => void elegir(o.indice)}>
                  <Burbuja letra={"ABCDE"[k]} llena={suya || correcta} tono={correcta ? "bien" : fin && suya ? "mal" : "grafito"} className={s.burbuja} />
                  <span dangerouslySetInnerHTML={{ __html: o.html }} />
                  {fin && (correcta || suya) && <em>{correcta ? "Correcta" : "Tu respuesta"}</em>}
                </button>
              </li>
            );
          })}
        </ul>
        {error && <p className="aviso mal" role="alert">{error}</p>}
        <div aria-live="polite">
          {fin && (
            <div className={s.explicacion} data-bien={fin.acierto}>
              <h2>{fin.acierto ? "Bien" : "Esta no"}</h2>
              <p dangerouslySetInnerHTML={{ __html: fin.explicacion }} />
              <p><strong>{fin.toca === null ? "Ya la sabes: sale de tu repaso." : `Te la volvemos a preguntar el ${fechaCorta(new Date(fin.toca))}.`}</strong></p>
              <button ref={siguiente} type="button" className="boton" onClick={avanzar}>{n + 1 < tanda.length ? "Siguiente" : "Terminar"}</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
