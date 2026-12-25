import pg from "pg";
import { preparar } from "../../src/db/preparar";

const ADMIN = process.env.PRUEBA_URL_ADMIN ?? "postgres://cupo:cupo@localhost:5434/postgres";
const BASE = "cupo_prueba";
const conBase = (usuario?: [string, string]) => {
  const u = new URL(ADMIN);
  u.pathname = `/${BASE}`;
  if (usuario) [u.username, u.password] = usuario;
  return u.toString();
};

async function enElServidor(...ordenes: string[]) {
  const c = new pg.Client({ connectionString: ADMIN });
  await c.connect();
  try {
    for (const o of ordenes) await c.query(o);
  } finally {
    await c.end();
  }
}

/** Crea una base vacía solo para estas pruebas y la borra al terminar. */
export default async function () {
  await enElServidor(`drop database if exists ${BASE} with (force)`, `create database ${BASE}`);
  await preparar(conBase(), { sembrar: false });
  process.env.DATABASE_URL = conBase(["cupo_app", "cupo_app"]);
  process.env.PRUEBA_URL_DUENO = conBase();
  process.env.DB_CONEXIONES = "20";
  return () => enElServidor(`drop database if exists ${BASE} with (force)`);
}
