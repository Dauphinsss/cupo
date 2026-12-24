"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { probarComoAlumno, probarComoDocente } from "@/app/acciones";
import { Burbuja } from "./Burbuja";
import { crearCampo, type Fuente } from "./campo";
import { useEnPantalla, useGuion, useMovimiento, VideoFondo } from "./movimiento";
import { pintarSala, DURACION_SALA, ALUMNOS } from "./sala";
import s from "./secciones.module.css";

function useEscena<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const visible = useEnPantalla(ref, "-15%");
  const { activo } = useMovimiento();
  return { ref, corre: visible && activo };
}

/* ---------- Se corta internet ---------- */

const PULSOS = Array.from({ length: 17 }, (_, i) => (i === 16 ? 2600 : i === 12 ? 900 : 620));
const CORTE = 4;
const VUELVE = 11;

export function Corte() {
  const { ref, corre } = useEscena<HTMLElement>();
  const t = useGuion(PULSOS, corre);
  const celular = Math.min(12, t);
  const conSenal = t < CORTE || t >= VUELVE;
  const servidor = t < CORTE ? t : t < VUELVE ? CORTE - 1 : celular;
  const pendientes = celular - servidor;
  const estado = t < CORTE ? "Con conexión" : t < VUELVE ? "Sin conexión" : "Volvió la señal";

  return (
    <section className={s.corte} id="alumnos" ref={ref}>
      <VideoFondo nombre="lampara-libros" className={s.corteVideo} descripcion="Un estudiante trabaja de noche con libros y una lámpara" />
      <div className={s.corteTexto}>
        <h2><span>Se corta internet.</span> <span>El examen sigue.</span></h2>
        <p>Cada respuesta se guarda primero en el celular y se envía sola cuando vuelve la señal. El reloj lo lleva el servidor, igual para todos.</p>
      </div>
      <div className={s.cable} data-senal={conSenal}>
        <Fila nombre="En su celular" cuenta={celular} />
        <div className={s.enlace}>
          <span className={s.punto} />
          <strong>{estado}</strong>
          {pendientes > 0 && <span>{pendientes === 1 ? "1 por enviar" : `${pendientes} por enviar`}</span>}
        </div>
        <Fila nombre="En el servidor" cuenta={servidor} tono="bien" escalon={t >= VUELVE} />
      </div>
    </section>
  );
}

function Fila({ nombre, cuenta, tono = "grafito", escalon = false }: { nombre: string; cuenta: number; tono?: "grafito" | "bien"; escalon?: boolean }) {
  return (
    <div className={s.fila}>
      <span className={s.filaNombre}>{nombre}</span>
      <div className={s.filaCirculos}>
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} style={escalon ? { ["--espera" as string]: `${Math.max(0, i - CORTE + 1) * 70}ms` } : undefined}>
            <Burbuja llena={i < cuenta} tono={tono} letra={"BCDAACBDBADC"[i]} />
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Resultado ---------- */

// c: correcta, x: incorrecta, -: en blanco. Es un alumno inventado.
const MATERIAS = [
  { nombre: "Matemáticas", marcas: "cccxcccxccccc-ccxccc" },
  { nombre: "Física", marcas: "ccxcccxcx-ccxccx-cxc" },
  { nombre: "Química", marcas: "cccxxccccxccc-cccxcc" },
  { nombre: "Biología", marcas: "cccccccxccccccccxccc" },
];
const aciertos = (m: string) => [...m].filter((c) => c === "c").length;
const TOTAL_ACIERTOS = MATERIAS.reduce((n, m) => n + aciertos(m.marcas), 0);
const tiempo = (n: number, c: string) => 0.6 + (((n * 7919) % 31) / 31) * 0.28 + (c === "x" ? 0.16 : 0);

type Explicacion = { materia: string; numero: number; texto: ReactNode };

export function Resultado({ explicaciones }: { explicaciones: Explicacion[] }) {
  const { ref, corre } = useEscena<HTMLElement>();
  const ritmo = useRef(explicaciones.map(() => 5200)).current;
  const actual = useGuion(ritmo, corre);
  const numeroActual = explicaciones[actual]?.numero;

  return (
    <section className={s.resultado} ref={ref}>
      <div className={s.resultadoTexto}>
        <h2>Entrega y ya sabe qué estudiar</h2>
        <p>Cada círculo es una pregunta. Mientras más grande, más tiempo le tomó.</p>
        <VideoFondo nombre="mesa-desde-arriba" className={s.resultadoVideo} descripcion="Escritorio con cuadernos y calculadora visto desde arriba" />
      </div>

      <div className={s.boleta}>
        <p className={s.puntaje}>
          <strong>{TOTAL_ACIERTOS}</strong> de 80 correctas
        </p>
        <ul className={s.leyenda}>
          <li><i data-tipo="c"><b /></i>Correcta</li>
          <li><i data-tipo="x"><b /></i>Incorrecta</li>
          <li><i data-tipo="-"><b /></i>En blanco</li>
        </ul>
        <div className={s.materias}>
          {MATERIAS.map((m, f) => (
            <div key={m.nombre} className={s.materiaFila}>
              <span className={s.materiaNombre}>{m.nombre}</span>
              <span className={s.materiaNota}>{aciertos(m.marcas)} de 20</span>
              <div className={s.marcas}>
                {[...m.marcas].map((c, i) => {
                  const n = f * 20 + i + 1;
                  return (
                    <i key={i} data-tipo={c} data-actual={n === numeroActual}>
                      <b style={{ transform: `scale(${tiempo(n, c).toFixed(2)})` }} />
                    </i>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className={s.explicaciones}>
          {explicaciones.map((e, i) => (
            <div key={e.numero} data-actual={i === actual}>
              <h3>Pregunta {e.numero}, {e.materia}</h3>
              <p>{e.texto}</p>
              <p className={s.repaso}>Te la volvemos a preguntar mañana, en 3 días y en una semana.</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Sala en vivo ---------- */

const mil = (n: number) => n.toLocaleString("es-BO");

export function Sala() {
  const { ref, corre } = useEscena<HTMLElement>();
  const lienzo = useRef<HTMLCanvasElement>(null);
  const t = useRef(7);
  const [cuenta, setCuenta] = useState({ hora: "08:41:20", esperando: 0, rindiendo: ALUMNOS, sinSenal: 0, entregaron: 0 });

  useEffect(() => {
    const c = lienzo.current;
    if (!c) return;
    let cuadro = 0, previo = performance.now(), ultimo = 0;
    const pintar = (ahora: number) => {
      if (corre) t.current = (t.current + Math.min(100, ahora - previo) / 1000) % DURACION_SALA;
      previo = ahora;
      const n = pintarSala(c, t.current);
      if (ahora - ultimo > 90) {
        ultimo = ahora;
        setCuenta(n);
      }
      if (corre) cuadro = requestAnimationFrame(pintar);
    };
    if (corre && t.current === 7) t.current = 0;
    cuadro = requestAnimationFrame(pintar);
    const o = new ResizeObserver(() => pintarSala(c, t.current));
    o.observe(c);
    return () => {
      cancelAnimationFrame(cuadro);
      o.disconnect();
    };
  }, [corre]);

  return (
    <section className={s.sala} id="institutos" ref={ref}>
      <div className={s.salaCabeza}>
        <div>
          <h2>A las ocho empiezan todos</h2>
          <p>Desde la sala en vivo el instituto ve quién ya entró, por dónde va y a quién se le fue la señal. Cada círculo es un alumno.</p>
        </div>
        <img src="/media/alumnos-escribiendo.webp" alt="Alumnos escribiendo en un aula" loading="lazy" width={1800} height={1202} />
      </div>
      <div className={s.salaDatos}>
        <span className={s.salaHora}>{cuenta.hora}</span>
        <dl>
          <div data-t="esperando"><dt>Esperando</dt><dd>{mil(cuenta.esperando)}</dd></div>
          <div data-t="rindiendo"><dt>Rindiendo</dt><dd>{mil(cuenta.rindiendo)}</dd></div>
          <div data-t="senal"><dt>Sin señal</dt><dd>{mil(cuenta.sinSenal)}</dd></div>
          <div data-t="entregaron"><dt>Entregaron</dt><dd>{mil(cuenta.entregaron)}</dd></div>
        </dl>
      </div>
      <canvas ref={lienzo} className={s.salaLienzo} role="img" aria-label="Recreación de una sala con 1.500 alumnos ficticios" />
      <p className={s.nota}>Recreación con {mil(ALUMNOS)} alumnos ficticios.</p>
    </section>
  );
}

/* ---------- Análisis de preguntas ---------- */

const CASOS = [
  { numero: 14, arriba: 9, abajo: 2, titulo: "Esta sí separa", texto: "La acierta quien estudió. Vale la pena repetirla." },
  { numero: 31, arriba: 5, abajo: 6, titulo: "Esta no mide nada", texto: "Da lo mismo saber o no saber. Conviene cambiarla." },
];
const RITMO_CASOS = CASOS.map(() => 4600);

export function Analisis() {
  const { ref, corre } = useEscena<HTMLElement>();
  const i = useGuion(RITMO_CASOS, corre);
  const caso = CASOS[i]!;
  return (
    <section className={s.analisis} ref={ref}>
      <VideoFondo nombre="resolviendo-grafico" className={s.analisisVideo} descripcion="Un docente señala un gráfico en el cuaderno de un alumno" />
      <div className={s.analisisTexto}>
        <h2>También califica a las preguntas</h2>
        <p>Después de cada simulacro, el docente ve cuáles sirven y cuáles sobran.</p>
        <div className={s.caso}>
          <div className={s.grupo}><span>Los 10 mejores</span><div>{Array.from({ length: 10 }, (_, k) => <Burbuja key={k} llena={k < caso.arriba} tono="bien" />)}</div></div>
          <div className={s.grupo}><span>Los 10 más bajos</span><div>{Array.from({ length: 10 }, (_, k) => <Burbuja key={k} llena={k < caso.abajo} tono="bien" />)}</div></div>
          <div className={s.casoTexto} key={i}>
            <h3>Pregunta {caso.numero}. {caso.titulo}</h3>
            <p>{caso.texto}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Colores por instituto y cierre ---------- */

const INSTITUTOS = [
  { nombre: "Instituto Jacarandá", color: "#5b3fc4", foto: "birretes-manos" },
  { nombre: "Academia Ceibo", color: "#c22a34", foto: "pizarra-aula" },
  { nombre: "Preuniversitario Laguna", color: "#0b66b2", foto: "tiza-integral" },
];
const RITMO_MARCAS = INSTITUTOS.map(() => 2900);

const TUNARI: Fuente[] = [
  { src: "/media/tunari.webp", foco: [0.5, 0.6], ancla: [0.5, 0.6], niveles: [0.28, 0.95, 1.2] },
];

export function Cierre() {
  const { ref, corre } = useEscena<HTMLElement>();
  const i = useGuion(RITMO_MARCAS, corre);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const l = lienzo.current;
    if (!l) return;
    const campo = crearCampo(l, TUNARI, {
      celda: (w) => (w < 760 ? 8 : 13),
      intro: false,
      quieto: () => null,
      familia: "sans-serif",
    });
    if (!campo) return;
    const alDesplazar = () => {
      const r = l.getBoundingClientRect();
      const avance = (innerHeight - r.top) / (r.height * 0.95);
      if (avance > -0.3 && avance < 2.5) campo.revelar(Math.min(1, Math.max(0, avance)));
    };
    alDesplazar();
    addEventListener("scroll", alDesplazar, { passive: true });
    const o = new ResizeObserver(() => { campo.medir(); alDesplazar(); });
    o.observe(l);
    return () => {
      removeEventListener("scroll", alDesplazar);
      o.disconnect();
      campo.cerrar();
    };
  }, []);

  return (
    <>
      <section className={s.institutos} ref={ref} aria-label="Con el nombre y el color de cada instituto">
        {INSTITUTOS.map((m, k) => (
          <div key={m.nombre} className={s.placa} data-actual={k === i} data-previa={k === (i + INSTITUTOS.length - 1) % INSTITUTOS.length} style={{ background: m.color }}>
            <img src={`/media/${m.foto}.webp`} alt="" loading="lazy" decoding="async" />
            <p>Con su nombre y su color</p>
            <h2>{m.nombre}</h2>
            <div className={s.placaFila}>{Array.from({ length: 5 }, (_, n) => <Burbuja key={n} letra={"ABCDE"[n]} llena={n === (k * 2 + 1) % 5} />)}</div>
          </div>
        ))}
      </section>
      <section className={s.cierre}>
        <div className={s.cierreTexto}>
          <h2>Que ese día ya no sea la primera vez</h2>
          <div className={s.cierreAcciones}>
            <form action={probarComoAlumno}><button>Rendir un simulacro</button></form>
            <form action={probarComoDocente}><button data-claro>Ver el panel del instituto</button></form>
          </div>
        </div>
        <canvas ref={lienzo} className={s.tunari} role="img" aria-label="El cerro Tunari al atardecer sobre Cochabamba" />
      </section>
      <footer className={s.pie}>
        <p>Cupo es un proyecto independiente. No pertenece a ninguna universidad y sus preguntas son propias. Los institutos, alumnos y puntajes que se muestran son inventados.</p>
        <p>
          Foto del Tunari: <a href="https://commons.wikimedia.org/wiki/File:Panorama_urbano_con_el_Cerro_Tunari,_Cochabamba.jpg">Rolando Claure</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a>, adaptada con círculos. Otras fotos de Unsplash y videos de Mixkit.
        </p>
      </footer>
    </>
  );
}
