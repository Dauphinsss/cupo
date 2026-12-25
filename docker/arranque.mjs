/**
 * Arranca la web en varios procesos que comparten el puerto, uno por núcleo hasta 4 (o los que diga PROCESOS).
 * Node atiende con un solo hilo: con un solo proceso, mil alumnos que empiezan a la vez hacen una sola fila.
 * Ningún proceso guarda nada que los demás necesiten: el estado está en PostgreSQL.
 */
import cluster from "node:cluster";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";

const ARCHIVO = "/secretos/pase";

/** Si no se dio SECRETO, crea uno al azar la primera vez y lo guarda en un volumen: ni fijo en el repositorio, ni nuevo en cada reinicio. */
function secreto() {
  if (process.env.SECRETO) return process.env.SECRETO;
  try {
    // «wx» falla si ya existe: si arrancan dos copias a la vez, ambas usan el mismo.
    writeFileSync(ARCHIVO, randomBytes(32).toString("base64url"), { flag: "wx", mode: 0o600 });
  } catch (e) {
    if (e.code !== "EEXIST") throw new Error(`No se pudo guardar el secreto en ${ARCHIVO}. Define SECRETO o monta un volumen en /secretos.`, { cause: e });
  }
  return readFileSync(ARCHIVO, "utf8").trim();
}

if (cluster.isPrimary) {
  process.env.SECRETO = secreto();
  if (process.env.SECRETO.length < 32) throw new Error("SECRETO debe tener al menos 32 caracteres.");
  const procesos = Math.max(1, Number(process.env.PROCESOS) || Math.min(4, availableParallelism()));
  // DB_CONEXIONES es el total: se reparte para no pasar el máximo de PostgreSQL.
  const DB_CONEXIONES = String(Math.max(2, Math.floor(Number(process.env.DB_CONEXIONES || 40) / procesos)));
  let cerrando = false;
  for (let i = 0; i < procesos; i++) cluster.fork({ DB_CONEXIONES });
  cluster.on("exit", (p, codigo) => {
    if (cerrando) return;
    console.error(`El proceso ${p.process.pid} se detuvo (${codigo}). Arranca otro.`);
    // La pausa evita un bucle a toda velocidad si algo falla siempre al arrancar.
    setTimeout(() => !cerrando && cluster.fork({ DB_CONEXIONES }), 1000);
  });
  for (const s of ["SIGTERM", "SIGINT"])
    process.on(s, () => {
      cerrando = true;
      for (const p of Object.values(cluster.workers)) p.process.kill(s);
    });
} else {
  await import("./server.js");
}
