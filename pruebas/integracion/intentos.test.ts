import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Base, conInstituto, fondo } from "@/db/cliente";
import { intentos, repasos, simulacros, usuarios } from "@/db/esquema";
import { TOLERANCIA_MS } from "@/dominio/reloj";
import { copiaDe, paseDe, paseValido } from "@/servidor/contenido";
import { barrer, empezar, entregar, guardar, type Inicio } from "@/servidor/intentos";
import type { Sesion } from "@/servidor/sesion";
import { crearAlumno, crearInstituto, crearSimulacro, db as todo, dueno, type Escuela, HORA, intentoDe, marca, respuestasDe } from "./apoyo";

let x: Escuela;
beforeAll(async () => { x = await crearInstituto(); });
afterAll(async () => { await fondo.end(); await dueno.end(); });

const en = <T,>(s: Sesion, f: (db: Base) => Promise<T>) => conInstituto(s.institutoId, f);
const iniciar = async (s: Sesion, simulacroId = x.simulacro.id, ahora?: Date) => (await en(s, (db) => empezar(db, s, simulacroId, ahora))) as Inicio;
const alumno = () => crearAlumno(x.institutoId, x);
const deEste = (extra: Parameters<typeof crearSimulacro>[0] | object = {}) => crearSimulacro({ institutoId: x.institutoId, facultadId: x.facultadId, preguntas: x.preguntas.slice(0, 6), ...extra });

describe("empezar", () => {
  it("dos veces a la vez da un solo intento", async () => {
    const s = await alumno();
    const r = await Promise.all(Array.from({ length: 8 }, () => iniciar(s)));
    expect(new Set(r.map((i) => i.intentoId)).size).toBe(1);
    expect(new Set(r.map((i) => i.semilla)).size).toBe(1);
    expect(await todo.select().from(intentos).where(eq(intentos.alumnoId, s.usuarioId))).toHaveLength(1);
  });
  it("no deja empezar antes de abrir ni después de cerrar", async () => {
    const s = await alumno();
    const luego = await deEste({ abre: new Date(Date.now() + HORA) });
    await expect(iniciar(s, luego.id)).rejects.toMatchObject({ estado: 425 });
    const cerrado = await deEste({ abre: new Date(Date.now() - 2 * HORA), cierra: new Date(Date.now() - HORA) });
    await expect(iniciar(s, cerrado.id)).rejects.toMatchObject({ estado: 410 });
    expect(await todo.select().from(intentos).where(eq(intentos.alumnoId, s.usuarioId))).toHaveLength(0);
  });
  it("llegar unos milisegundos antes no da error, y el tiempo corre desde la apertura", async () => {
    const abre = new Date(Date.now() + HORA);
    const s = await deEste({ abre });
    const r = await iniciar(await alumno(), s.id, new Date(abre.getTime() - 40));
    expect(r.limite).toBe(abre.getTime() + 60 * 60_000);
    expect((await intentoDe(r.intentoId)).inicio).toEqual(abre);
    await expect(iniciar(await alumno(), s.id, new Date(abre.getTime() - 1500))).rejects.toMatchObject({ estado: 425 });
  });
  it("quien entra tarde termina cuando cierra el simulacro", async () => {
    const cierra = new Date(Date.now() + 10 * 60_000);
    expect((await iniciar(await alumno(), (await deEste({ cierra })).id)).limite).toBe(cierra.getTime());
  });
  it("al volver a entrar recupera el mismo examen con sus respuestas", async () => {
    const s = await alumno();
    const a = await iniciar(s);
    await en(s, (db) => guardar(db, s, a.intentoId, [marca(x.preguntas[1]!.id, 3, 5)]));
    const b = await iniciar(s);
    expect(b).toMatchObject({ intentoId: a.intentoId, semilla: a.semilla, limite: a.limite, respuestas: [{ preguntaId: x.preguntas[1]!.id, opcion: 3, secuencia: 5 }] });
  });
  it("un programado se rinde una vez; una práctica, las que quiera", async () => {
    const s = await alumno();
    const a = await iniciar(s);
    await en(s, (db) => entregar(db, s, a.intentoId, []));
    expect(await iniciar(s)).toEqual({ entregadoId: a.intentoId });
    const p = await deEste({ modo: "practica" });
    const uno = await iniciar(s, p.id);
    await en(s, (db) => entregar(db, s, uno.intentoId, []));
    expect((await iniciar(s, p.id)).intentoId).not.toBe(uno.intentoId);
  });
  it("no encuentra el simulacro de otro instituto", async () => {
    const otro = await crearInstituto();
    await expect(iniciar(await alumno(), otro.simulacro.id)).rejects.toMatchObject({ estado: 404 });
  });
});

describe("guardar", () => {
  it("un envío viejo que llega tarde no pisa a uno nuevo", async () => {
    const s = await alumno();
    const { intentoId } = await iniciar(s);
    const p = x.preguntas[0]!.id;
    await en(s, (db) => guardar(db, s, intentoId, [marca(p, 2, 20)]));
    await en(s, (db) => guardar(db, s, intentoId, [marca(p, 1, 10)]));
    expect((await respuestasDe(intentoId)).get(p)).toMatchObject({ opcion: 2, secuencia: 20 });
    await en(s, (db) => guardar(db, s, intentoId, [marca(p, 3, 31), marca(p, 0, 30)]));
    expect((await respuestasDe(intentoId)).get(p)).toMatchObject({ opcion: 3, secuencia: 31 });
  });
  it("cuenta las respondidas y no las que se dejaron en blanco", async () => {
    const s = await alumno();
    const { intentoId } = await iniciar(s);
    await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[0]!.id, 0), marca(x.preguntas[1]!.id, 1), marca(x.preguntas[2]!.id, null)]));
    expect((await intentoDe(intentoId)).respondidas).toBe(2);
    await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[0]!.id, null, 2)]));
    expect((await intentoDe(intentoId)).respondidas).toBe(1);
  });
  it("después del límite acepta dentro de la tolerancia y lo deja anotado", async () => {
    const s = await alumno();
    const { intentoId, limite } = await iniciar(s);
    const r = await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[0]!.id, 0)], new Date(limite + TOLERANCIA_MS - 1000)));
    expect(r.estado).toBe("abierto");
    expect(await intentoDe(intentoId)).toMatchObject({ tarde: true, respondidas: 1, entregado: null });
  });
  it("fuera de la tolerancia cierra el examen y no guarda lo que llega", async () => {
    const s = await alumno();
    const { intentoId, limite } = await iniciar(s);
    await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[0]!.id, 0)]));
    const r = await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[1]!.id, 1)], new Date(limite + TOLERANCIA_MS + 1000)));
    expect(r.estado).toBe("cerrado");
    expect((await respuestasDe(intentoId)).size).toBe(1);
    const it_ = await intentoDe(intentoId);
    expect(it_).toMatchObject({ correctas: 1, tarde: false });
    expect(it_.entregado!.getTime()).toBe(limite);
  });
  it("descarta preguntas que no son de ese examen", async () => {
    const s = await alumno();
    const { intentoId } = await iniciar(s);
    const otro = await crearInstituto();
    await en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[7]!.id, 0), marca(otro.preguntas[0]!.id, 0), marca(x.preguntas[0]!.id, 0)]));
    expect([...(await respuestasDe(intentoId)).keys()]).toEqual([x.preguntas[0]!.id]);
  });
  it("nadie responde ni entrega el examen de otro", async () => {
    const [s, intruso] = [await alumno(), await alumno()];
    const { intentoId } = await iniciar(s);
    await expect(en(intruso, (db) => guardar(db, intruso, intentoId, [marca(x.preguntas[0]!.id, 0)]))).rejects.toMatchObject({ estado: 404 });
    await expect(en(intruso, (db) => entregar(db, intruso, intentoId, []))).rejects.toMatchObject({ estado: 404 });
    const deOtro = (await crearInstituto()).alumno;
    await expect(en(deOtro, (db) => guardar(db, deOtro, intentoId, []))).rejects.toMatchObject({ estado: 404 });
    expect(await intentoDe(intentoId)).toMatchObject({ respondidas: 0, entregado: null });
  });
});

describe("entregar", () => {
  it("guarda el puntaje con el descuento y agenda el repaso de lo fallado", async () => {
    const s = await alumno();
    const sim = await deEste({ puntosCorrecta: 2, puntosIncorrecta: 0.5 });
    const { intentoId } = await iniciar(s, sim.id);
    // Correctas 0, 1, 2 y 3; incorrecta la 4; en blanco la 5.
    const cambios = [0, 1, 2, 3].map((i) => marca(x.preguntas[i]!.id, i % 4)).concat(marca(x.preguntas[4]!.id, 3));
    await en(s, (db) => entregar(db, s, intentoId, cambios));
    expect(await intentoDe(intentoId)).toMatchObject({ correctas: 4, incorrectas: 1, respondidas: 5, puntaje: 7.5 });
    const r = await todo.select().from(repasos).where(eq(repasos.alumnoId, s.usuarioId));
    expect(r.map((f) => f.preguntaId).sort()).toEqual([x.preguntas[4]!.id, x.preguntas[5]!.id].sort());
    for (const f of r) expect(Math.round((f.toca.getTime() - Date.now()) / HORA)).toBe(24);
  });
  it("dos veces no cambia nada, ni con respuestas nuevas", async () => {
    const s = await alumno();
    const { intentoId } = await iniciar(s);
    await en(s, (db) => entregar(db, s, intentoId, [marca(x.preguntas[0]!.id, 0)]));
    const antes = await intentoDe(intentoId);
    await Promise.all([1, 2, 3].map((k) => en(s, (db) => entregar(db, s, intentoId, [marca(x.preguntas[k]!.id, k, 99)]))));
    expect({ ...(await intentoDe(intentoId)), visto: null }).toEqual({ ...antes, visto: null });
    expect((await respuestasDe(intentoId)).size).toBe(1);
  });
  it("guardar y entregar a la vez deja el puntaje igual a las respuestas guardadas", async () => {
    for (let v = 0; v < 12; v++) {
      const s = await alumno();
      const { intentoId } = await iniciar(s);
      await Promise.all([
        en(s, (db) => entregar(db, s, intentoId, [marca(x.preguntas[0]!.id, 0)])),
        ...[1, 2, 3].map((k) => en(s, (db) => guardar(db, s, intentoId, [marca(x.preguntas[k]!.id, k)]))),
      ]);
      const guardadas = await respuestasDe(intentoId);
      expect((await intentoDe(intentoId)).correctas).toBe(guardadas.size);
      expect(guardadas.has(x.preguntas[0]!.id)).toBe(true);
    }
  });
  it("si vuelve a fallar una pregunta que ya repasaba, no la aleja", async () => {
    const s = await alumno();
    const toca = new Date(Date.now() + 2 * HORA);
    await todo.insert(repasos).values({ institutoId: x.institutoId, alumnoId: s.usuarioId, preguntaId: x.preguntas[0]!.id, escalon: 2, toca });
    const { intentoId } = await iniciar(s);
    await en(s, (db) => entregar(db, s, intentoId, []));
    const [f] = await todo.select().from(repasos).where(and(eq(repasos.alumnoId, s.usuarioId), eq(repasos.preguntaId, x.preguntas[0]!.id)));
    expect(f).toMatchObject({ escalon: 0, toca });
  });
});

describe("barrer", () => {
  it("cierra los vencidos, respeta la tolerancia y borra solo a los invitados viejos", async () => {
    const [vencido, tolerado] = [await alumno(), await alumno()];
    const [a, b] = [await iniciar(vencido), await iniciar(tolerado)];
    await en(vencido, (db) => guardar(db, vencido, a.intentoId, [marca(x.preguntas[0]!.id, 0)]));
    await todo.update(intentos).set({ limite: new Date(Date.now() - TOLERANCIA_MS - 5000) }).where(eq(intentos.id, a.intentoId));
    await todo.update(intentos).set({ limite: new Date(Date.now() - 5000) }).where(eq(intentos.id, b.intentoId));
    const hace3dias = new Date(Date.now() - 72 * HORA);
    const [viejo, nuevo, normal] = [await crearAlumno(x.institutoId, x, { invitado: true, creado: hace3dias }), await crearAlumno(x.institutoId, x, { invitado: true }), await crearAlumno(x.institutoId, x, { creado: hace3dias })];
    const suyo = await iniciar(viejo);
    await en(viejo, (db) => entregar(db, viejo, suyo.intentoId, [marca(x.preguntas[0]!.id, 1)]));

    expect(await barrer()).toBe(1);
    expect(await intentoDe(a.intentoId)).toMatchObject({ correctas: 1, respondidas: 1 });
    expect((await intentoDe(a.intentoId)).entregado).not.toBeNull();
    expect((await intentoDe(b.intentoId)).entregado).toBeNull();
    const quedan = async (s: Sesion) => (await todo.select().from(usuarios).where(eq(usuarios.id, s.usuarioId))).length;
    expect([await quedan(viejo), await quedan(nuevo), await quedan(normal)]).toEqual([0, 1, 1]);
    expect(await intentoDe(suyo.intentoId)).toBeUndefined();
    expect(await barrer()).toBe(0);
  });
});

describe("contenido", () => {
  it("no manda la correcta ni la explicación", async () => {
    const { json } = await copiaDe(x.institutoId, x.simulacro.id, 1);
    const lista = JSON.parse(json);
    expect(lista).toHaveLength(6);
    for (const p of lista) expect(Object.keys(p).sort()).toEqual(["html", "id", "imagen", "materia", "opciones"]);
    expect(json).not.toMatch(/SECRETO-EXPLICACION|correcta|explicacion/i);
  });
  it("mil pedidos a la vez hacen una sola consulta", async () => {
    const s = await deEste();
    const copias = await Promise.all(Array.from({ length: 1000 }, () => copiaDe(x.institutoId, s.id, 1)));
    expect(new Set(copias).size).toBe(1);
  });
  it("una versión nueva del simulacro trae contenido nuevo", async () => {
    const s = await deEste();
    const v1 = await copiaDe(x.institutoId, s.id, 1);
    await todo.update(simulacros).set({ version: 2 }).where(eq(simulacros.id, s.id));
    expect(await copiaDe(x.institutoId, s.id, 2)).not.toBe(v1);
  });
  it("el pase no sirve para otro instituto, simulacro ni versión", () => {
    const pase = paseDe("i", "s", 1);
    expect(paseValido("i", "s", 1, pase)).toBe(true);
    for (const [i, s, v] of [["j", "s", 1], ["i", "t", 1], ["i", "s", 2]] as const) expect(paseValido(i, s, v, pase)).toBe(false);
    expect(paseValido("i", "s", 1, "")).toBe(false);
  });
});
