/**
 * Mueve alumnos ficticios contra la API real, para ver la sala en vivo con gente.
 *
 *   npx tsx scripts/simular-sala.ts --alumnos 40 --segundos 90
 *
 * Opciones: --url, --instituto (slug), --simulacro (id), --alumnos, --segundos y --dejar (no borra los exámenes al final).
 * Entra a la base como dueña solo para crear las sesiones y para borrar lo que creó.
 */
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import pg from "pg";

const { values: op } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3300" }, instituto: { type: "string", default: "jacaranda" }, simulacro: { type: "string" },
    alumnos: { type: "string", default: "40" }, segundos: { type: "string", default: "90" }, dejar: { type: "boolean", default: false },
  },
});
const N = Number(op.alumnos), DURA = Number(op.segundos) * 1000;
if (!(N > 0 && N <= 3000) || !(DURA >= 5000)) throw new Error("Usa entre 1 y 3000 alumnos y al menos 5 segundos.");

const base = new pg.Client({ connectionString: process.env.DATABASE_URL_ADMIN ?? "postgres://cupo:cupo@localhost:5434/cupo" });
await base.connect();
const uno = async <T extends pg.QueryResultRow>(q: string, v: unknown[]) => (await base.query<T>(q, v)).rows[0];

const ins = await uno<{ id: string; nombre: string }>("select id, nombre from institutos where slug = $1", [op.instituto]);
if (!ins) throw new Error(`No existe el instituto «${op.instituto}».`);
const sim = op.simulacro
  ? await uno<{ id: string; titulo: string }>("select id, titulo from simulacros where id = $1 and instituto_id = $2", [op.simulacro, ins.id])
  : await uno<{ id: string; titulo: string }>("select id, titulo from simulacros where instituto_id = $1 and modo = 'programado' and abre <= now() and cierra > now() order by abre desc limit 1", [ins.id]);
if (!sim) throw new Error("No hay un simulacro programado abierto. Indica uno con --simulacro.");

// Primero los alumnos que todavía no lo empezaron; si faltan, se crean algunos y se borran al final.
const libres = (await base.query<{ id: string }>("select u.id from usuarios u where u.instituto_id = $1 and u.rol = 'alumno' and not u.invitado and u.usuario <> 'alumno' and not exists (select 1 from intentos i where i.simulacro_id = $2 and i.alumno_id = u.id) order by random() limit $3", [ins.id, sim.id, N])).rows.map((r) => r.id);
const creados: string[] = [];
if (libres.length < N) {
  const marca = randomBytes(3).toString("hex");
  const { rows } = await base.query<{ id: string }>("insert into usuarios (instituto_id, rol, usuario, nombre, apodo) select $1, 'alumno', 'sim-' || $2 || '-' || g, 'Alumno simulado ' || lpad(g::text, 4, '0'), 'Simulado ' || g from generate_series(1, $3::int) g returning id", [ins.id, marca, N - libres.length]);
  creados.push(...rows.map((r) => r.id));
}
const ids = [...libres, ...creados];
const fichas = ids.map((id) => ({ id, token: randomBytes(32).toString("base64url") }));
const huella = (t: string) => createHash("sha256").update(t).digest("hex");
await base.query("insert into sesiones (huella, instituto_id, usuario_id, vence) select h, $1, u::uuid, now() + interval '3 hours' from unnest($2::text[], $3::text[]) x(h, u)", [ins.id, fichas.map((f) => huella(f.token)), ids]);

const intentos: string[] = [];
let limpio = false;
async function limpiar() {
  if (limpio) return;
  limpio = true;
  await base.query("delete from sesiones where huella = any($1)", [fichas.map((f) => huella(f.token))]);
  if (!op.dejar) {
    await base.query("delete from intentos where id = any($1::uuid[])", [intentos]);
    // Al entregar se agendan repasos: se borran solo los que nacieron en esta corrida.
    await base.query("delete from repasos where alumno_id = any($1::uuid[]) and toca >= $2::timestamptz + interval '1 day'", [ids, new Date(inicio)]);
    await base.query("delete from usuarios where id = any($1::uuid[])", [creados]);
  }
  await base.end();
}
let parar = false;
process.on("SIGINT", () => { parar = true; });

const inicio = Date.now();
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
let fallos = 0, entregados = 0;

async function alumno({ token }: { token: string }, k: number) {
  const pedir = async (ruta: string, metodo: string, cuerpo?: unknown) => {
    const r = await fetch(op.url + ruta, { method: metodo, headers: { cookie: `cupo_sesion=${ins!.id}.${token}`, ...(cuerpo ? { "content-type": "application/json" } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
    if (!r.ok) throw new Error(`${metodo} ${ruta.replace(/[0-9a-f-]{36}/g, "…")}: ${r.status}`);
    return r.json();
  };
  // Dos de cada tres entran al inicio; el resto llega tarde.
  await espera(k % 3 ? Math.random() * 2500 : Math.random() * DURA * 0.25);
  if (parar) return;
  const it = await pedir(`/api/simulacros/${sim!.id}/empezar`, "POST");
  if (it.entregadoId) return;
  intentos.push(it.intentoId);
  const preguntas = (await pedir(`/api/simulacros/${sim!.id}/contenido?v=${it.version}&pase=${it.pase}`, "GET")) as { id: string; opciones: unknown[] }[];
  const fin = inicio + DURA * (0.72 + Math.random() * 0.26);
  const seCorta = Math.random() < 0.1 ? Date.now() + Math.random() * DURA * 0.3 : Infinity;
  let cortado = false, sec = Date.now(), ultimo = Date.now();
  const pendientes: unknown[] = [];
  for (const [i, p] of preguntas.entries()) {
    const faltan = Math.max(0, fin - Date.now()) / (preguntas.length - i);
    await espera(faltan * (0.4 + Math.random() * 1.2));
    if (parar) return;
    if (Math.random() < 0.95) pendientes.push({ preguntaId: p.id, opcion: Math.floor(Math.random() * p.opciones.length), marcada: Math.random() < 0.08, tiempoMs: Math.round(faltan * 40), secuencia: ++sec });
    // Al que se le va la señal deja de dar noticias un buen rato y después manda todo junto.
    if (!cortado && Date.now() > seCorta) { cortado = true; await espera(Math.min(38_000, DURA * 0.4)); }
    if (pendientes.length && (Date.now() - ultimo > 900 || i === preguntas.length - 1)) { await pedir(`/api/intentos/${it.intentoId}/respuestas`, "PUT", { cambios: pendientes.splice(0) }); ultimo = Date.now(); }
  }
  await pedir(`/api/intentos/${it.intentoId}/entregar`, "POST", { cambios: [] });
  entregados++;
}

console.log(`${N} alumnos en «${sim.titulo}» de ${ins.nombre} durante ${op.segundos} s.\nMira la sala en ${op.url}/panel/simulacros/${sim.id}`);
try {
  await Promise.all(fichas.map((f, k) => alumno(f, k).catch((e) => { if (fallos++ < 3) console.error(e.message); })));
  console.log(`Entregaron ${entregados} de ${N}${fallos ? `, y fallaron ${fallos}` : ""}. ${op.dejar ? "Los exámenes quedaron guardados." : "Se borró todo lo que se creó."}`);
} finally {
  await limpiar();
}
