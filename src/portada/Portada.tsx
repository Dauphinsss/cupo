"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { probarComoAlumno } from "@/app/acciones";
import { Burbuja } from "./Burbuja";
import { crearCampo, type Campo, type Fuente } from "./campo";
import { BotonMovimiento, useEnPantalla, useGuion, useMovimiento } from "./movimiento";
import s from "./portada.module.css";

export type PreguntaMuestra = {
  materia: string;
  enunciado: ReactNode;
  opciones: ReactNode[];
  correcta: number;
};

// Una imagen por respuesta: el alumno, el reloj, el lápiz, la ciudad y el final.
const FUENTES: Fuente[] = [
  { src: "/media/campo-estudio.webp", video: "/media/campo-estudio.mp4", foco: [0.5, 0.3], ancla: [0.31, 0.33], anclaMovil: [0.5, 0.2], escala: 1, escalaMovil: 0.6, niveles: [0.28, 0.95, 1.35] },
  { src: "/media/campo-cronometro.webp", foco: [0.405, 0.46], ancla: [0.31, 0.31], anclaMovil: [0.5, 0.24], escala: 1.9, escalaMovil: 1.3, niveles: [0.26, 0.78, 1] },
  { src: "/media/campo-lapiz.webp", foco: [0.3, 0.45], ancla: [0.32, 0.29], anclaMovil: [0.5, 0.24], escala: 0.95, escalaMovil: 0.62, niveles: [0.34, 0.86, 1.1] },
  { src: "/media/campo-tunari.webp", foco: [0.5, 0.6], ancla: [0.36, 0.36], anclaMovil: [0.5, 0.29], escala: 0.95, escalaMovil: 0.6, niveles: [0.34, 0.95, 1.4] },
  { src: "/media/campo-birretes.webp", foco: [0.55, 0.45], ancla: [0.33, 0.31], anclaMovil: [0.5, 0.24], escala: 0.95, escalaMovil: 0.6, niveles: [0.25, 0.92, 1.2] },
];

const LETRAS = ["A", "B", "C", "D"];
// Leer, marcar, guardar. En milisegundos.
const RITMO = [2100, 900, 1500] as const;
const PRIMERA = 12;
const TOTAL = 80;

const dos = (n: number) => String(n).padStart(2, "0");
const hora = (t: number) => `${dos(Math.floor(t / 3600))}:${dos(Math.floor(t / 60) % 60)}:${dos(t % 60)}`;

export function Portada({ preguntas }: { preguntas: PreguntaMuestra[] }) {
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const titular = useRef<HTMLDivElement>(null);
  const campo = useRef<Campo | null>(null);
  const opciones = useRef<(HTMLLIElement | null)[]>([]);
  const { activo } = useMovimiento();
  const visible = useEnPantalla(seccion);
  const corre = activo && visible;

  const duraciones = useRef(preguntas.flatMap(() => [...RITMO])).current;
  const paso = useGuion(duraciones, corre);
  const indice = Math.floor(paso / RITMO.length);
  const fase = paso % RITMO.length;
  const [vuelta, setVuelta] = useState(0);
  const [segundos, setSegundos] = useState(2 * 3600 + 41 * 60 + 7);

  useEffect(() => {
    if (!lienzo.current) return;
    const c = crearCampo(lienzo.current, FUENTES, {
      celda: (w) => (w < 760 ? 7 : Math.min(14, Math.max(9, w / 150))),
      intro: !matchMedia("(prefers-reduced-motion: reduce)").matches,
      // El texto va sobre papel limpio, hasta el borde izquierdo e inferior.
      quieto: () => {
        const r = titular.current?.getBoundingClientRect();
        return r ? new DOMRect(-4000, r.top - 8, 4000 + r.right, 4000) : null;
      },
      familia: getComputedStyle(document.body).fontFamily,
    });
    campo.current = c;
    if (!c) return;
    const o = new ResizeObserver(() => c.medir());
    o.observe(lienzo.current);
    if (titular.current) o.observe(titular.current);
    return () => {
      o.disconnect();
      c.cerrar();
      campo.current = null;
    };
  }, []);

  useEffect(() => campo.current?.correr(corre), [corre]);

  useEffect(() => {
    if (!corre) return;
    const id = setInterval(() => setSegundos((t) => (t > 0 ? t - 1 : 9667)), 1000);
    return () => clearInterval(id);
  }, [corre]);

  // Al marcar, la onda sale del círculo que se acaba de llenar. Una sola vez por paso.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `paso` ya resume a los demás
  useEffect(() => {
    if (fase !== 1) return;
    const r = opciones.current[indice * 4 + (preguntas[indice]?.correcta ?? 0)]?.getBoundingClientRect();
    if (r) campo.current?.onda(vuelta * preguntas.length + indice + 1, r.left + 24, r.top + r.height / 2);
    if (indice === preguntas.length - 1) setVuelta((v) => v + 1);
  }, [paso]);

  const respondidas = PRIMERA - 1 + indice + (fase > 0 ? 1 : 0);

  return (
    <header className={s.portada} ref={seccion}>
      <canvas ref={lienzo} className={s.campo} aria-hidden="true" />

      <nav className={s.barra} aria-label="Principal">
        <Link href="/" className={s.marca} aria-label="Cupo, inicio">
          Cup<Burbuja llena className={s.marcaO} />
        </Link>
        <div className={s.enlaces}>
          <a href="#alumnos">Alumnos</a>
          <a href="#institutos">Institutos</a>
          <Link href="/entrar" className={s.entrar}>Entrar</Link>
          <BotonMovimiento className={s.pausa} />
        </div>
      </nav>

      <div className={s.cuerpo}>
        <div className={s.texto} ref={titular}>
          <h1>Rinde el examen antes del examen</h1>
          <p>
            Simulacros de ingreso para los preuniversitarios de Cochabamba. Con reloj, mapa de preguntas y el puntaje apenas entregas.
          </p>
          <div className={s.acciones}>
            <form action={probarComoAlumno}><button className={s.principal}>Rendir un simulacro</button></form>
            <a className={s.secundaria} href="#institutos">Es para mi instituto</a>
          </div>
        </div>

        <div className={s.hoja} role="img" aria-label="Demostración: un simulacro que se responde solo, pregunta por pregunta">
          <div className={s.hojaCabeza}>
            <span className={s.reloj}>{hora(segundos)}</span>
            <span className={s.estado} data-guardado={fase === 2}>
              {fase === 2 ? "Guardado" : fase === 1 ? "Guardando" : `Pregunta ${PRIMERA + indice} de ${TOTAL}`}
            </span>
          </div>

          <div className={s.pila}>
            {preguntas.map((p, i) => (
              <div key={i} className={s.pregunta} data-actual={i === indice}>
                <p className={s.materia}>{p.materia}</p>
                <div className={s.enunciado}>{p.enunciado}</div>
                <ol className={s.opciones}>
                  {p.opciones.map((o, j) => (
                    <li key={j} ref={(n) => { opciones.current[i * 4 + j] = n; }} data-marcada={i === indice && fase > 0 && j === p.correcta}>
                      <Burbuja letra={LETRAS[j]} llena={i === indice && fase > 0 && j === p.correcta} className={s.opcionBurbuja} />
                      <span>{o}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <div className={s.mapa}>
            {Array.from({ length: TOTAL }, (_, i) => (
              <i key={i} data-llena={i < respondidas} data-marcada={i === 5 || i === 8} data-actual={i === PRIMERA - 1 + indice} />
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
