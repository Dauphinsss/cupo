/**
 * Prueba de carga en un comando: `npm run carga` (1.500 alumnos) o `npm run carga -- 200`.
 * Levanta una copia aparte de Cupo, la mide con k6 dentro de la misma red, revisa la base y borra todo.
 *   --dejar        no apaga la copia al terminar
 *   --sin-compilar usa la imagen que ya existe
 */
import { execFile, execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const SALIDA = join(RAIZ, "carga", "salida");
const N = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 1500);
const dejar = process.argv.includes("--dejar");
const RESPUESTAS = 12;
const ESPERA = 22;

const base = ["compose", "-p", "cupo-carga", "-f", "docker-compose.yml", "-f", "carga/compose.yml"];
const docker = (args, op = {}) => execFileSync("docker", [...base, ...args], { cwd: RAIZ, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "inherit"], ...op });
const sql = (archivo, vars = {}) =>
  docker(["exec", "-T", "db", "psql", "-U", "cupo", "-d", "cupo", "-q", ...Object.entries(vars).flatMap(([k, v]) => ["-v", `${k}=${v}`])], { input: readFileSync(join(RAIZ, "carga", archivo), "utf8") });
const ultima = (s) => JSON.parse(s.split("\n").filter((l) => l.startsWith("{")).at(-1));
const coma = (n) => String(n).replace(".", ",");
const ms = (v) => (v >= 1000 ? `${coma((v / 1000).toFixed(2))} s` : `${Math.round(v)} ms`);
const miles = (n) => n.toLocaleString("es-BO");

mkdirSync(SALIDA, { recursive: true });
let bien = false;
try {
  console.log("Levantando una copia aparte de Cupo…");
  const callado = { stdio: ["ignore", "ignore", "inherit"] };
  docker(["up", "-d", "--wait", process.argv.includes("--sin-compilar") ? "--no-build" : "--build", "web"], callado);
  docker(["pull", "-q", "k6"], callado);
  sql("borrar.sql");

  const p = ultima(sql("preparar.sql", { alumnos: N, espera: ESPERA }));
  writeFileSync(join(SALIDA, "alumnos.json"), JSON.stringify({ galletas: p.galletas }));
  console.log(`${miles(N)} alumnos con la sesión abierta. El simulacro abre en ${Math.round((p.inicio - Date.now()) / 1000)} segundos.`);

  const consumo = { web: { cpu: 0, mem: "sin dato" }, db: { cpu: 0, mem: "sin dato" } };
  const mirar = () => execFile("docker", ["stats", "--no-stream", "--format", "{{.Name}};{{.CPUPerc}};{{.MemUsage}}", "cupo-carga-web-1", "cupo-carga-db-1"], (_, s) => {
    for (const l of (s ?? "").trim().split("\n")) {
      const [n, cpu, mem] = l.split(";");
      const c = n?.includes("-web-") ? consumo.web : n?.includes("-db-") ? consumo.db : null;
      if (c && Number.parseFloat(cpu) > c.cpu) Object.assign(c, { cpu: Number.parseFloat(cpu), mem: mem.split(" / ")[0] });
    }
  });
  const vigia = setInterval(mirar, 2500);
  const codigo = await new Promise((listo) => {
    const hijo = execFile("docker", [...base, "run", "--rm", "-T", "k6"], { cwd: RAIZ, maxBuffer: 1 << 28, env: { ...process.env, ALUMNOS: N, INICIO: p.inicio, SIMULACRO: p.simulacro } }, (e) => listo(e ? (e.code ?? 1) : 0));
    hijo.stderr.pipe(process.stderr);
  });
  clearInterval(vigia);
  if (codigo) throw new Error(`k6 terminó con código ${codigo}.`);

  const m = JSON.parse(readFileSync(join(SALIDA, "resumen.json"), "utf8"));
  const c = ultima(sql("comprobar.sql", { respuestas: RESPUESTAS }));
  const nombres = { espera: "Abrir su página en la espera", empezar: "Empezar", contenido: "Bajar las 80 preguntas", guardar: "Guardar una respuesta", latido: "Latido", entregar: "Entregar y calificar" };
  const filas = Object.entries(nombres).map(([k, t]) => {
    const v = m[`t_${k}`]?.values, e = m[`e_${k}`]?.values;
    return v ? `| ${t} | ${miles(v.count)} | ${ms(v.med)} | ${ms(v["p(95)"])} | ${ms(v["p(99)"])} | ${ms(v.max)} | ${e.passes} |` : `| ${t} | 0 | | | | | |`;
  });
  const l = m.t_listo_para_responder?.values;
  const errores = Object.keys(nombres).reduce((n, k) => n + (m[`e_${k}`]?.values.passes ?? 0), 0);
  const fallas = [
    c.intentos !== N && `hay ${c.intentos} intentos y debían ser ${N}`,
    c.alumnosConMasDeUno && `${c.alumnosConMasDeUno} alumnos tienen más de un intento`,
    c.entregados !== N && `entregaron ${c.entregados} de ${N}`,
    c.respuestasGuardadas !== c.respuestasEsperadas && `hay ${c.respuestasGuardadas} respuestas y debían ser ${c.respuestasEsperadas}`,
    c.respuestasDistintas && `${c.respuestasDistintas} respuestas no son la última que marcó el alumno`,
    c.puntajesMalCalculados && `${c.puntajesMalCalculados} puntajes no coinciden`,
  ].filter(Boolean);
  bien = !fallas.length;

  const informe = [
    `Fecha: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. ${miles(N)} alumnos. Equipo: ${cpus()[0].model.trim()}, ${cpus().length} hilos, ${Math.round(totalmem() / 2 ** 30)} GB. k6, la web y la base compartieron la misma máquina.`,
    "",
    "| Paso | Pedidos | Mitad (p50) | p95 | p99 | Máximo | Errores |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...filas,
    "",
    l ? `Desde la hora de inicio hasta tener las preguntas: ${ms(l.med)} la mitad de los alumnos, ${ms(l["p(95)"])} el 95 % y ${ms(l.max)} el último.` : "Ningún alumno llegó a tener las preguntas.",
    "",
    `Los ${miles(c.intentos)} intentos quedaron registrados en ${coma(c.segundosEntrePrimeroYUltimo)} s, del primero al último.`,
    "",
    `Mayor uso visto: web ${coma(consumo.web.cpu)} % de un núcleo y ${consumo.web.mem}; base ${coma(consumo.db.cpu)} % y ${consumo.db.mem}.`,
    "",
    bien
      ? `Comprobación en la base: ${miles(c.intentos)} intentos, ninguno repetido, ${miles(c.entregados)} entregados y ${miles(c.respuestasGuardadas)} respuestas, todas iguales a la última que marcó cada alumno. Los puntajes coinciden.`
      : `Comprobación en la base: FALLÓ. ${fallas.join("; ")}.`,
    "",
    `Pedidos con error: ${errores}.`,
  ].join("\n");
  writeFileSync(join(SALIDA, "informe.md"), `${informe}\n`);
  console.log(`\n${informe}\n\nGuardado en carga/salida/informe.md`);
  sql("borrar.sql");
} finally {
  // Las sesiones de prueba no se dejan en el disco.
  rmSync(join(SALIDA, "alumnos.json"), { force: true });
  if (!dejar) spawnSync("docker", [...base, "--profile", "carga", "down", "-v", "--remove-orphans"], { cwd: RAIZ, stdio: "ignore" });
}
process.exit(bien ? 0 : 1);
