"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { fechaLarga, horaDe, numero, plural } from "@/dominio/formato";
import { enReloj } from "@/dominio/reloj";
import { almacenLocal } from "@/examen/almacen";
import { MotorExamen, type Vista } from "@/examen/motor";
import { Burbuja } from "@/portada/Burbuja";
import s from "./examen.module.css";

type Datos = {
  id: string; titulo: string; cuantas: number; minutos: number; resta: number; unaVez: boolean;
  abre: number; cierra: number | null; ahora: number; enCurso: boolean;
};

const LETRAS = "ABCDE";

export function Examen(d: Datos) {
  const [motor, setMotor] = useState<MotorExamen | null>(null);
  const arrancado = useRef(false);
  const empezar = useCallback(() => {
    if (arrancado.current) return;
    arrancado.current = true;
    const m = new MotorExamen(d.id, almacenLocal());
    setMotor(m);
    void m.cargar();
  }, [d.id]);

  // Si ya había empezado, entra directo. También cuando recarga sin internet y la página es una copia vieja.
  useEffect(() => {
    if (d.enCurso) empezar();
    else void almacenLocal().leer(d.id).then((g) => { if (g) empezar(); }).catch(() => {});
  }, [d.id, d.enCurso, empezar]);

  return motor ? <Rindiendo motor={motor} /> : <Puerta {...d} empezar={empezar} />;
}

/* ---------- Antes de empezar ---------- */

const sinCambios = () => () => {};

function Puerta({ titulo, cuantas, minutos, resta, unaVez, abre, cierra, ahora, empezar }: Datos & { empezar: () => void }) {
  const [falta, setFalta] = useState(Math.max(0, abre - ahora));
  const espera = falta > 0;
  // El botón llega dibujado del servidor. Hasta que el código cargue, tocarlo no haría nada.
  const listo = useSyncExternalStore(sinCambios, () => true, () => false);

  useEffect(() => {
    if (abre <= ahora) return;
    let desfase = ahora - Date.now();
    // La hora la da el servidor. Se pide de nuevo por si la página estaba guardada en el historial.
    const pedirHora = async () => {
      const r = await fetch("/api/salud", { cache: "no-store" }).catch(() => null);
      const f = Date.parse(r?.headers.get("date") ?? "");
      if (f) desfase = f - Date.now();
    };
    void pedirHora();
    const ajuste = setInterval(pedirHora, 60_000);
    // Hasta un segundo de diferencia entre alumnos, para que no lleguen todos en el mismo instante.
    const reparto = Math.random() * 1000;
    const paso = setInterval(() => {
      const f = abre - (Date.now() + desfase);
      setFalta(Math.max(0, f));
      if (f <= -reparto) empezar();
    }, 250);
    return () => { clearInterval(ajuste); clearInterval(paso); };
  }, [abre, ahora, empezar]);

  return (
    <main className={s.puerta}>
      <div className={s.fila} aria-hidden="true">{[..."ABCDE"].map((l, i) => <Burbuja key={l} letra={l} llena={!espera && i === 1} />)}</div>
      <h1>{titulo}</h1>
      <ul className={s.reglas}>
        <li><strong>{cuantas}</strong> preguntas</li>
        <li><strong>{minutos}</strong> minutos</li>
        <li><strong>{resta > 0 ? `−${numero(resta)}` : "0"}</strong> por incorrecta</li>
      </ul>
      <div className={s.detalle}>
        <p>El reloj lo lleva el servidor y no se detiene, aunque cierres la página.</p>
        <p>Si se corta internet, sigue respondiendo. Tus respuestas se guardan en este dispositivo y se envían solas al volver la señal.</p>
        {unaVez && <p>Este simulacro se rinde una sola vez.</p>}
        {cierra !== null && cierra - Math.max(abre, ahora) < minutos * 60_000 && <p className="aviso ojo">Cierra a las {horaDe(new Date(cierra))}, así que tendrás menos de {minutos} minutos.</p>}
      </div>
      {espera ? (
        <div className={s.cuenta}>
          <p>Abre el {fechaLarga(new Date(abre))}. Empieza solo, no hace falta recargar.</p>
          <span className="cifra-grande" suppressHydrationWarning role="timer">{falta > 86_400_000 ? plural(Math.floor(falta / 86_400_000), "día", "días") : enReloj(falta)}</span>
        </div>
      ) : (
        <button type="button" className={`boton ${s.empezar}`} disabled={!listo} onClick={empezar}>Empezar</button>
      )}
      <Link href="/alumno" className={s.volver}>Volver a mis simulacros</Link>
    </main>
  );
}

/* ---------- Durante el examen ---------- */

const estadoTexto = (v: Vista) =>
  v.conexion === "sin-conexion" ? (v.pendientes ? `Sin conexión, ${numero(v.pendientes)} por enviar` : "Sin conexión") : v.conexion === "guardando" ? "Guardando" : "Guardado";

function Rindiendo({ motor }: { motor: MotorExamen }) {
  const v = useSyncExternalStore(motor.oir, motor.leer, motor.leer);
  const router = useRouter();
  const entrega = useRef<HTMLDialogElement>(null);
  const mapa = useRef<HTMLDialogElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const p = v.preguntas[v.actual];
  const r = p && v.respuestas.get(p.id);

  useEffect(() => {
    motor.reanudar();
    const visible = () => (document.hidden ? motor.pausarTiempo() : motor.reanudarTiempo());
    addEventListener("online", motor.volvioLaRed);
    addEventListener("offline", motor.seFueLaRed);
    document.addEventListener("visibilitychange", visible);
    return () => {
      removeEventListener("online", motor.volvioLaRed);
      removeEventListener("offline", motor.seFueLaRed);
      document.removeEventListener("visibilitychange", visible);
      motor.cerrar();
    };
  }, [motor]);

  useEffect(() => { if (v.destino) router.replace(v.destino); }, [v.destino, router]);

  // Copia de la página, para poder recargarla sin internet.
  const lista = v.fase === "rindiendo";
  useEffect(() => {
    if (!lista || process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((reg) => {
      const cargados = performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/")).map((u) => u.pathname + u.search);
      reg.active?.postMessage({ guardar: [location.pathname, ...new Set(cargados)] });
    }).catch(() => {});
  }, [lista]);

  const [hacia, setHacia] = useState(0);
  const ir = useCallback((n: number) => {
    setHacia(Math.sign(n - motor.leer().actual));
    motor.ir(n);
    cuerpo.current?.focus({ preventScroll: true });
    if (cuerpo.current && cuerpo.current.getBoundingClientRect().top < 0) scrollTo({ top: 0, behavior: "instant" });
  }, [motor]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      const x = motor.leer();
      const q = x.preguntas[x.actual];
      if (!q || x.fase !== "rindiendo") return;
      const k = LETRAS.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && k >= 0 && k < q.orden.length) motor.responder(q.id, q.orden[k]!);
      else if (e.key === "ArrowRight") ir(x.actual + 1);
      else if (e.key === "ArrowLeft") ir(x.actual - 1);
      else if (e.key.toLowerCase() === "m") motor.marcar(q.id);
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [motor, ir]);

  // Deslizar de lado cambia de pregunta. Solo cuenta un gesto claramente horizontal: hacia abajo la página se mueve normal.
  const dedo = useRef<{ x: number; y: number } | null>(null);
  const bajar = (e: React.TouchEvent) => { const t = e.touches[0]!; dedo.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; };
  const soltar = (e: React.TouchEvent) => {
    const d = dedo.current, t = e.changedTouches[0]!;
    dedo.current = null;
    if (!d) return;
    const dx = t.clientX - d.x;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(t.clientY - d.y) * 2.2) ir(v.actual + (dx < 0 ? 1 : -1));
  };

  if (v.fase === "error")
    return (
      <main className={s.puerta}>
        <h1>No se pudo abrir el examen</h1>
        <p role="alert">{v.error}</p>
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => location.reload()}>Probar otra vez</button>
          <Link className="boton claro" href="/alumno">Mis simulacros</Link>
        </div>
      </main>
    );
  if (v.fase === "cargando" || v.fase === "entregado" || !p)
    return <main className={s.puerta} aria-busy="true"><div className={`${s.fila} ${s.carga}`} aria-hidden="true">{[..."ABCDE"].map((l) => <Burbuja key={l} letra={l} />)}</div><p role="status">{v.fase === "entregado" ? "Examen entregado. Abriendo tu resultado." : "Preparando tu examen"}</p></main>;
  if (v.fase === "entregando")
    return (
      <main className={s.puerta}>
        <div className={`${s.fila} ${v.conexion === "sin-conexion" ? "" : s.carga}`} aria-hidden="true">{[..."ABCDE"].map((l) => <Burbuja key={l} letra={l} llena />)}</div>
        <h1>{v.conexion === "sin-conexion" ? "Tu examen espera la señal" : "Entregando tu examen"}</h1>
        <p role="status">
          {v.conexion === "sin-conexion"
            ? "Está completo y guardado en este dispositivo. Se entrega solo apenas vuelva internet. Si cierras la página, ábrela de nuevo cuando tengas señal."
            : "Un momento, estamos calculando tu puntaje."}
        </p>
      </main>
    );

  const total = v.preguntas.length;
  const respondidas = v.preguntas.filter((q) => (v.respuestas.get(q.id)?.opcion ?? null) !== null).length;
  const marcadas = v.preguntas.filter((q) => v.respuestas.get(q.id)?.marcada).length;
  const ultima = v.actual === total - 1;
  const casillas = <Mapa v={v} ir={(n) => { mapa.current?.close(); ir(n); }} />;

  return (
    <>
      <header className={s.barra}>
        <Reloj motor={motor} />
        <span className={s.estado} data-estado={v.conexion} role="status">{estadoTexto(v)}</span>
        <button type="button" className={`boton chico ${s.entregar}`} onClick={() => entrega.current?.showModal()}>Entregar</button>
      </header>
      <div className={s.mesa}>
        <main className={s.hoja}>
          <div ref={cuerpo} tabIndex={-1} className={s.pregunta} key={p.id} data-hacia={hacia} onTouchStart={bajar} onTouchEnd={soltar}>
            <div className={s.sobre}>
              <h1><span>Pregunta {v.actual + 1}</span> <small>de {total}, {p.materia}</small></h1>
              <button type="button" className={s.marcar} aria-pressed={!!r?.marcada} onClick={() => motor.marcar(p.id)}>{r?.marcada ? "Marcada para revisar" : "Marcar para revisar"}</button>
            </div>
            <div className="enunciado-app" dangerouslySetInnerHTML={{ __html: p.html }} />
            {p.imagen && (
              <img className="figura" src={p.imagen} alt="Figura de la pregunta" />
            )}
            <ul className={s.opciones}>
              {p.orden.map((o, k) => (
                <li key={o}>
                  <button type="button" aria-pressed={r?.opcion === o} onClick={() => motor.responder(p.id, o)}>
                    <Burbuja letra={LETRAS[k]} llena={r?.opcion === o} className={s.burbuja} />
                    <span className="solo-lector">Opción {LETRAS[k]}: </span>
                    <span dangerouslySetInnerHTML={{ __html: p.opciones[o]! }} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className={s.pie}>
            <button type="button" className="boton claro" disabled={v.actual === 0} onClick={() => ir(v.actual - 1)}>Anterior</button>
            <button type="button" className={`boton claro ${s.abrirMapa}`} onClick={() => mapa.current?.showModal()} aria-label={`Ver el mapa, ${respondidas} de ${total} respondidas`}>{respondidas} de {total}</button>
            {ultima ? <button type="button" className="boton lapiz" onClick={() => entrega.current?.showModal()}>Terminar</button> : <button type="button" className="boton" onClick={() => ir(v.actual + 1)}>Siguiente</button>}
          </div>
          {(r?.opcion ?? null) !== null && <button type="button" className={s.borrar} onClick={() => motor.responder(p.id, null)}>Dejar esta en blanco</button>}
        </main>
        <aside className={s.lado} aria-label="Mapa de preguntas">
          <p className={s.avance}><strong>{respondidas}</strong> de {total} respondidas</p>
          {casillas}
          <p className={s.teclas}>También con el teclado: A a {LETRAS[p.orden.length - 1]} para responder, flechas para avanzar y M para marcar.</p>
        </aside>
      </div>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: con teclado se cierra con Escape o con el botón Cerrar */}
      <dialog ref={mapa} className={s.panelMapa} aria-label="Mapa de preguntas" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className={s.panelDentro}>
          <div className={s.panelCabeza}><p className={s.avance}><strong>{respondidas}</strong> de {total} respondidas</p><button type="button" className="boton chico claro" onClick={() => mapa.current?.close()}>Cerrar</button></div>
          {casillas}
        </div>
      </dialog>
      <dialog ref={entrega} aria-labelledby="titulo-entrega">
        <h2 id="titulo-entrega">¿Entregar el examen?</h2>
        <ul className={s.resumen}>
          <li>{respondidas === total ? "Respondiste todas las preguntas." : `Te ${total - respondidas === 1 ? "queda" : "quedan"} ${plural(total - respondidas, "pregunta vacía", "preguntas vacías")}.`}</li>
          {marcadas > 0 && <li>Tienes {plural(marcadas, "marcada", "marcadas")} para revisar.</li>}
          {v.conexion === "sin-conexion" && <li>Ahora no hay conexión: se entregará apenas vuelva.</li>}
        </ul>
        <p>Después de entregar no se puede cambiar.</p>
        <div className="fila-botones">
          <button type="button" className="boton" onClick={() => { entrega.current?.close(); void motor.entregar(); }}>Entregar ahora</button>
          <button type="button" className="boton claro" onClick={() => entrega.current?.close()}>Seguir</button>
        </div>
      </dialog>
    </>
  );
}

function Reloj({ motor }: { motor: MotorExamen }) {
  const [queda, setQueda] = useState(() => motor.restante());
  useEffect(() => {
    const id = setInterval(() => {
      const q = motor.restante();
      setQueda(q);
      if (q <= 0) void motor.entregar();
    }, 250);
    return () => clearInterval(id);
  }, [motor]);
  const min = Math.ceil(queda / 60_000);
  return (
    <>
      <span className={`cifra-grande ${s.reloj}`} data-apuro={queda < 5 * 60_000} role="timer" aria-label={`Quedan ${plural(min, "minuto", "minutos")}`}>{enReloj(queda)}</span>
      <span className="solo-lector" aria-live="polite">{[10, 5, 1].includes(min) ? `Quedan ${plural(min, "minuto", "minutos")}` : ""}</span>
    </>
  );
}

function Mapa({ v, ir }: { v: Vista; ir: (n: number) => void }) {
  const materias = [...new Set(v.preguntas.map((p) => p.materia))];
  return (
    <div className={s.mapa} data-denso={v.preguntas.length > 60}>
      {materias.map((m) => (
        <section key={m} aria-label={m}>
          <h2>{m}</h2>
          <div>
            {v.preguntas.map((p, i) => {
              if (p.materia !== m) return null;
              const r = v.respuestas.get(p.id);
              const lista = (r?.opcion ?? null) !== null;
              return (
                <button key={p.id} type="button" data-lista={lista} data-marcada={!!r?.marcada} aria-current={i === v.actual ? "step" : undefined} onClick={() => ir(i)} aria-label={`Pregunta ${i + 1}, ${lista ? "respondida" : "vacía"}${r?.marcada ? ", marcada" : ""}`}>
                  {i + 1}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <ul className={s.claves} aria-hidden="true"><li><i data-lista="true" />Respondida</li><li><i data-marcada="true" />Marcada</li><li><i />Vacía</li></ul>
    </div>
  );
}
