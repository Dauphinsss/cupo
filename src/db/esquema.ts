import { sql } from "drizzle-orm";
import {
  bigint, boolean, customType, foreignKey, index, integer, jsonb, pgEnum, pgPolicy, pgTable, primaryKey, real, smallint, text, timestamp, unique, uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** Vacío o ausente se vuelve NULL, y NULL no es igual a nada: sin instituto fijado no se ve ninguna fila. */
const mio = sql`instituto_id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)`;
const aislado = () => pgPolicy("solo_su_instituto", { for: "all", using: mio, withCheck: mio });

const id = () => uuid("id").primaryKey().default(sql`uuidv7()`);
const momento = (n: string) => timestamp(n, { withTimezone: true, mode: "date" });
const delInstituto = () => uuid("instituto_id").notNull().references(() => institutos.id, { onDelete: "cascade" });

export const rol = pgEnum("rol", ["alumno", "docente"]);
export const modo = pgEnum("modo", ["practica", "programado"]);

export type Plan = { temaId: string; cantidad: number }[];
export type Opcion = { texto: string };
/** Lo que publicó la facultad, con su fuente. Lo que no publica va en `propuesto`. */
export type Oficial = {
  materias: string;
  examenes: { nombre: string; dia: string; hora?: string; inscripcion?: string }[];
  fuente: { nombre: string; url: string };
  revisado: string;
  confirmado: string[];
  propuesto: string[];
};

export const institutos = pgTable("institutos", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nombre: text("nombre").notNull(),
  color: text("color").notNull(),
}, () => [
  // Nombre y color se muestran antes de iniciar sesión; cambiarlos es solo del propio instituto.
  pgPolicy("ver_nombre_y_color", { for: "select", using: sql`true` }),
  pgPolicy("cambiar_el_propio", { for: "update", using: sql`id = (select nullif(current_setting('app.instituto_id', true), '')::uuid)` }),
]);

export const usuarios = pgTable("usuarios", {
  id: id(),
  institutoId: delInstituto(),
  rol: rol("rol").notNull(),
  usuario: text("usuario").notNull(),
  nombre: text("nombre").notNull(),
  apodo: text("apodo").notNull(),
  clave: text("clave"),
  invitado: boolean("invitado").notNull().default(false),
  creado: momento("creado").notNull().defaultNow(),
}, (t) => [
  unique("usuarios_por_instituto").on(t.institutoId, t.usuario),
  unique("usuarios_ref").on(t.institutoId, t.id),
  aislado(),
]);

export const sesiones = pgTable("sesiones", {
  huella: text("huella").primaryKey(),
  institutoId: delInstituto(),
  usuarioId: uuid("usuario_id").notNull(),
  vence: momento("vence").notNull(),
}, (t) => [
  foreignKey({ name: "sesiones_usuario", columns: [t.institutoId, t.usuarioId], foreignColumns: [usuarios.institutoId, usuarios.id] }).onDelete("cascade"),
  aislado(),
]);

export const materias = pgTable("materias", {
  id: id(),
  institutoId: delInstituto(),
  nombre: text("nombre").notNull(),
  orden: smallint("orden").notNull().default(0),
}, (t) => [unique("materias_por_instituto").on(t.institutoId, t.nombre), unique("materias_ref").on(t.institutoId, t.id), aislado()]);

export const temas = pgTable("temas", {
  id: id(),
  institutoId: delInstituto(),
  materiaId: uuid("materia_id").notNull(),
  nombre: text("nombre").notNull(),
}, (t) => [
  foreignKey({ name: "temas_materia", columns: [t.institutoId, t.materiaId], foreignColumns: [materias.institutoId, materias.id] }).onDelete("cascade"),
  unique("temas_por_materia").on(t.institutoId, t.materiaId, t.nombre),
  unique("temas_ref").on(t.institutoId, t.id),
  aislado(),
]);

export const imagenes = pgTable("imagenes", {
  id: id(),
  institutoId: delInstituto(),
  tipo: text("tipo").notNull(),
  bytes: bytea("bytes").notNull(),
}, (t) => [unique("imagenes_ref").on(t.institutoId, t.id), aislado()]);

export const preguntas = pgTable("preguntas", {
  id: id(),
  institutoId: delInstituto(),
  temaId: uuid("tema_id").notNull(),
  codigo: text("codigo").notNull(),
  enunciado: text("enunciado").notNull(),
  imagenId: uuid("imagen_id"),
  opciones: jsonb("opciones").$type<Opcion[]>().notNull(),
  correcta: smallint("correcta").notNull(),
  explicacion: text("explicacion").notNull(),
  activa: boolean("activa").notNull().default(true),
}, (t) => [
  foreignKey({ name: "preguntas_tema", columns: [t.institutoId, t.temaId], foreignColumns: [temas.institutoId, temas.id] }),
  foreignKey({ name: "preguntas_imagen", columns: [t.institutoId, t.imagenId], foreignColumns: [imagenes.institutoId, imagenes.id] }),
  unique("preguntas_codigo").on(t.institutoId, t.codigo),
  unique("preguntas_ref").on(t.institutoId, t.id),
  index("preguntas_por_tema").on(t.temaId),
  aislado(),
]);

export const facultades = pgTable("facultades", {
  id: id(),
  institutoId: delInstituto(),
  nombre: text("nombre").notNull(),
  minutos: smallint("minutos").notNull(),
  puntosCorrecta: real("puntos_correcta").notNull().default(1),
  puntosIncorrecta: real("puntos_incorrecta").notNull().default(0),
  plan: jsonb("plan").$type<Plan>().notNull(),
  /** Sobre 100. */
  notaMinima: smallint("nota_minima").notNull().default(51),
  cupos: integer("cupos"),
  oficial: jsonb("oficial").$type<Oficial>(),
}, (t) => [unique("facultades_por_instituto").on(t.institutoId, t.nombre), unique("facultades_ref").on(t.institutoId, t.id), aislado()]);

export const simulacros = pgTable("simulacros", {
  id: id(),
  institutoId: delInstituto(),
  facultadId: uuid("facultad_id").notNull(),
  titulo: text("titulo").notNull(),
  modo: modo("modo").notNull(),
  abre: momento("abre").notNull(),
  cierra: momento("cierra"),
  minutos: smallint("minutos").notNull(),
  puntosCorrecta: real("puntos_correcta").notNull(),
  puntosIncorrecta: real("puntos_incorrecta").notNull(),
  notaMinima: smallint("nota_minima").notNull().default(51),
  mezclar: boolean("mezclar").notNull().default(true),
  /** En un programado, las respuestas correctas se ven recién al cerrar: si no, quien entrega primero podría pasarlas. */
  claveAlCerrar: boolean("clave_al_cerrar").notNull().default(true),
  /** Sube cuando cambia una pregunta: así la copia en memoria y la del navegador se renuevan. */
  version: integer("version").notNull().default(1),
}, (t) => [
  foreignKey({ name: "simulacros_facultad", columns: [t.institutoId, t.facultadId], foreignColumns: [facultades.institutoId, facultades.id] }),
  unique("simulacros_ref").on(t.institutoId, t.id),
  aislado(),
]);

export const simulacroPreguntas = pgTable("simulacro_preguntas", {
  institutoId: delInstituto(),
  simulacroId: uuid("simulacro_id").notNull(),
  preguntaId: uuid("pregunta_id").notNull(),
  orden: smallint("orden").notNull(),
}, (t) => [
  primaryKey({ columns: [t.simulacroId, t.preguntaId] }),
  foreignKey({ name: "sp_simulacro", columns: [t.institutoId, t.simulacroId], foreignColumns: [simulacros.institutoId, simulacros.id] }).onDelete("cascade"),
  foreignKey({ name: "sp_pregunta", columns: [t.institutoId, t.preguntaId], foreignColumns: [preguntas.institutoId, preguntas.id] }),
  aislado(),
]);

export const intentos = pgTable("intentos", {
  id: id(),
  institutoId: delInstituto(),
  simulacroId: uuid("simulacro_id").notNull(),
  alumnoId: uuid("alumno_id").notNull(),
  numero: smallint("numero").notNull().default(1),
  semilla: integer("semilla").notNull(),
  inicio: momento("inicio").notNull().defaultNow(),
  limite: momento("limite").notNull(),
  visto: momento("visto").notNull().defaultNow(),
  respondidas: smallint("respondidas").notNull().default(0),
  entregado: momento("entregado"),
  /** Llegaron respuestas después del límite, dentro de la tolerancia por cortes de internet. */
  tarde: boolean("tarde").notNull().default(false),
  correctas: smallint("correctas"),
  incorrectas: smallint("incorrectas"),
  puntaje: real("puntaje"),
}, (t) => [
  foreignKey({ name: "intentos_simulacro", columns: [t.institutoId, t.simulacroId], foreignColumns: [simulacros.institutoId, simulacros.id] }).onDelete("cascade"),
  foreignKey({ name: "intentos_alumno", columns: [t.institutoId, t.alumnoId], foreignColumns: [usuarios.institutoId, usuarios.id] }).onDelete("cascade"),
  unique("intentos_unicos").on(t.simulacroId, t.alumnoId, t.numero),
  unique("intentos_ref").on(t.institutoId, t.id),
  index("intentos_por_alumno").on(t.alumnoId),
  index("intentos_abiertos").on(t.limite).where(sql`entregado is null`),
  aislado(),
]);

export const respuestas = pgTable("respuestas", {
  institutoId: delInstituto(),
  intentoId: uuid("intento_id").notNull(),
  preguntaId: uuid("pregunta_id").notNull(),
  opcion: smallint("opcion"),
  marcada: boolean("marcada").notNull().default(false),
  tiempoMs: integer("tiempo_ms").notNull().default(0),
  /** Orden que da el navegador. Un envío viejo que llega tarde no pisa a uno nuevo. */
  secuencia: bigint("secuencia", { mode: "number" }).notNull(),
}, (t) => [
  primaryKey({ columns: [t.intentoId, t.preguntaId] }),
  foreignKey({ name: "respuestas_intento", columns: [t.institutoId, t.intentoId], foreignColumns: [intentos.institutoId, intentos.id] }).onDelete("cascade"),
  foreignKey({ name: "respuestas_pregunta", columns: [t.institutoId, t.preguntaId], foreignColumns: [preguntas.institutoId, preguntas.id] }),
  aislado(),
]);

export const repasos = pgTable("repasos", {
  institutoId: delInstituto(),
  alumnoId: uuid("alumno_id").notNull(),
  preguntaId: uuid("pregunta_id").notNull(),
  escalon: smallint("escalon").notNull().default(0),
  toca: momento("toca").notNull(),
}, (t) => [
  primaryKey({ columns: [t.alumnoId, t.preguntaId] }),
  foreignKey({ name: "repasos_alumno", columns: [t.institutoId, t.alumnoId], foreignColumns: [usuarios.institutoId, usuarios.id] }).onDelete("cascade"),
  foreignKey({ name: "repasos_pregunta", columns: [t.institutoId, t.preguntaId], foreignColumns: [preguntas.institutoId, preguntas.id] }).onDelete("cascade"),
  aislado(),
]);
