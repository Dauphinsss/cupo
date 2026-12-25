import { check, sleep } from "k6";
import { SharedArray } from "k6/data";
import http from "k6/http";
import { Rate, Trend } from "k6/metrics";

/**
 * Cada usuario virtual es un alumno: abre su página, espera la hora y empieza en el mismo instante que los demás.
 * No reintenta. La aplicación real sí lo hace, así que aquí un error se ve como error.
 */
const N = Number(__ENV.ALUMNOS);
const T0 = Number(__ENV.INICIO);
const WEB = "http://web:3300";
const RESPUESTAS = 12;
const PAUSA = 2.5;

const galletas = new SharedArray("galletas", () => JSON.parse(open("/carga/salida/alumnos.json")).galletas);
const pasos = ["espera", "empezar", "contenido", "guardar", "latido", "entregar"];
const tiempo = Object.fromEntries(pasos.map((p) => [p, new Trend(`t_${p}`, true)]));
const error = Object.fromEntries(pasos.map((p) => [p, new Rate(`e_${p}`)]));
const listo = new Trend("t_listo_para_responder", true);

export const options = {
  scenarios: { alumnos: { executor: "per-vu-iterations", vus: N, iterations: 1, maxDuration: "150s", gracefulStop: "5s" } },
  summaryTrendStats: ["count", "med", "p(95)", "p(99)", "max"],
};

/** Si el cuerpo no es JSON legible, el pedido cuenta como error en vez de cortar al alumno. */
function leer(r) {
  try {
    return r.json();
  } catch {
    return null;
  }
}

/** Suma la espera por conectarse: para el alumno también es tiempo. */
function medir(paso, r, bien) {
  const ok = check(r, { [paso]: bien });
  tiempo[paso].add(r.timings.duration + r.timings.blocked + r.timings.connecting);
  error[paso].add(!ok);
  if (!ok && Math.random() < 0.02) console.error(`${paso}: ${r.status} ${r.error || String(r.body).slice(0, 160)}`);
  return ok;
}

export default function () {
  const i = __VU - 1;
  const opciones = { headers: { cookie: `cupo_sesion=${galletas[i]}`, "content-type": "application/json", "accept-encoding": "gzip" }, timeout: "30s" };
  const faltan = () => (T0 - Date.now()) / 1000;

  // Llegan repartidos y se quedan esperando la hora.
  sleep(Math.max(0, Math.random() * (faltan() - 5)));
  medir("espera", http.get(`${WEB}/alumno`, opciones), (r) => r.status === 200);
  // Mira la hora de a poco: con la máquina cargada, el reloj de Docker puede retroceder un par de segundos de golpe.
  while (faltan() > 0) sleep(Math.min(faltan(), 0.5));

  const antes = Date.now();
  const a = http.post(`${WEB}/api/simulacros/${__ENV.SIMULACRO}/empezar`, null, opciones);
  if (!medir("empezar", a, (r) => r.status === 200 && !!leer(r)?.intentoId)) return;
  const ini = leer(a);
  const c = http.get(`${WEB}/api/simulacros/${__ENV.SIMULACRO}/contenido?v=${ini.version}&pase=${ini.pase}`, opciones);
  if (!medir("contenido", c, (r) => r.status === 200 && r.headers["Content-Encoding"] === "gzip" && leer(r)?.length === 80)) return;
  listo.add(Date.now() - antes);
  const preguntas = leer(c).map((p) => p.id);

  const intento = `${WEB}/api/intentos/${ini.intentoId}`;
  const cambio = (k, opcion, secuencia) => ({ preguntaId: preguntas[k], opcion, marcada: false, tiempoMs: 1000 * (k + 1), secuencia });
  sleep(Math.random() * PAUSA);
  for (let k = 0; k < RESPUESTAS; k++) {
    // Duda antes de decidirse: la primera marca es otra, y debe quedar la segunda.
    const cambios = [cambio(k, (i + k + 1) % 4, 2 * k + 1), cambio(k, (i + k) % 4, 2 * k + 2)];
    medir("guardar", http.put(`${intento}/respuestas`, JSON.stringify({ cambios }), opciones), (r) => r.status === 200 && leer(r)?.estado === "abierto");
    if (k % 4 === 3) medir("latido", http.put(`${intento}/respuestas`, '{"cambios":[]}', opciones), (r) => r.status === 200);
    sleep(PAUSA * (0.7 + Math.random() * 0.6));
  }

  // Entregan todos en la misma ventana de 3 segundos, como cuando se acaba el tiempo.
  sleep(Math.max(0, (T0 + 40_000 - Date.now()) / 1000) + Math.random() * 3);
  medir("entregar", http.post(`${intento}/entregar`, '{"cambios":[]}', opciones), (r) => r.status === 200);
}

export function handleSummary(d) {
  return { "/carga/salida/resumen.json": JSON.stringify(d.metrics), stdout: "" };
}
