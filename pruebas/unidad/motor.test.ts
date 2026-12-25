import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Almacen, type Guardada, MotorExamen } from "@/examen/motor";

const T0 = new Date("2027-01-10T12:00:00Z").getTime();
const ID = "sim";
const preguntas = ["a", "b", "c"].map((id) => ({ id, materia: "Física", html: id, imagen: null, opciones: ["1", "2", "3", "4"] }));

function escenario() {
  const s = { red: true, estado: "abierto", guardadas: new Map<string, { opcion: number | null; secuencia: number }>(), envios: [] as unknown[][], entregado: false, demora: 0, temprano: 0 };
  const inicio = () => ({ intentoId: "int", semilla: 1, mezclar: false, version: 1, pase: "p", titulo: "T", ahora: Date.now(), limite: T0 + 600_000, respuestas: [...s.guardadas].map(([preguntaId, r]) => ({ preguntaId, marcada: false, tiempoMs: 0, ...r })) });
  const red = (async (url: string, o?: RequestInit) => {
    if (s.demora) await new Promise((r) => setTimeout(r, s.demora));
    if (!s.red) throw new TypeError("red");
    const cambios = o?.body ? JSON.parse(o.body as string).cambios : [];
    for (const c of cambios) if ((s.guardadas.get(c.preguntaId)?.secuencia ?? -1) < c.secuencia) s.guardadas.set(c.preguntaId, { opcion: c.opcion, secuencia: c.secuencia });
    if (url.endsWith("/empezar") && s.temprano-- > 0) return Response.json({ error: "Todavía no empieza.", codigo: "temprano" }, { status: 425 });
    if (url.endsWith("/empezar")) return Response.json(inicio());
    if (url.includes("/contenido")) return Response.json(preguntas);
    if (url.endsWith("/entregar")) { s.entregado = true; return Response.json({ intentoId: "int" }); }
    s.envios.push(cambios);
    return Response.json({ ahora: Date.now(), limite: T0 + 600_000, estado: s.estado });
  }) as typeof fetch;
  const disco = new Map<string, Guardada>();
  const almacen: Almacen = { leer: async (k) => structuredClone(disco.get(k)), escribir: async (k, g) => void disco.set(k, structuredClone(g)), borrar: async (k) => void disco.delete(k) };
  return { s, disco, nuevo: () => new MotorExamen(ID, almacen, red) };
}

beforeEach(() => { vi.useFakeTimers({ now: T0 }); vi.spyOn(Math, "random").mockReturnValue(0.5); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe("examen en el navegador", () => {
  it("guarda solo después de responder", async () => {
    const { s, nuevo } = escenario(); const m = nuevo(); await m.cargar();
    m.responder("a", 2);
    expect(m.vista.conexion).toBe("guardando");
    await vi.advanceTimersByTimeAsync(800);
    expect(m.vista).toMatchObject({ conexion: "guardado", pendientes: 0 });
    expect(s.guardadas.get("a")?.opcion).toBe(2);
    m.cerrar();
  });

  it("sin internet sigue respondiendo y al volver envía todo", async () => {
    const { s, nuevo } = escenario(); const m = nuevo(); await m.cargar();
    s.red = false;
    m.responder("a", 0); await vi.advanceTimersByTimeAsync(800);
    m.responder("b", 1); m.responder("c", 3);
    expect(m.vista).toMatchObject({ conexion: "sin-conexion", pendientes: 3, fase: "rindiendo" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(s.guardadas.size).toBe(0);
    s.red = true; m.volvioLaRed();
    await vi.advanceTimersByTimeAsync(500);
    expect([...s.guardadas].map(([k, v]) => [k, v.opcion]).sort()).toEqual([["a", 0], ["b", 1], ["c", 3]]);
    expect(m.vista).toMatchObject({ conexion: "guardado", pendientes: 0 });
    m.cerrar();
  });

  it("si recarga sin internet recupera las respuestas y el tiempo", async () => {
    const { s, nuevo } = escenario(); const m = nuevo(); await m.cargar();
    s.red = false; m.responder("b", 2); await vi.advanceTimersByTimeAsync(100); m.cerrar();
    await vi.advanceTimersByTimeAsync(60_000);
    const otra = nuevo(); await otra.cargar();
    expect(otra.vista.fase).toBe("rindiendo");
    expect(otra.vista.respuestas.get("b")?.opcion).toBe(2);
    expect(Math.round(otra.restante() / 1000)).toBe(540);
    s.red = true; otra.volvioLaRed(); await vi.advanceTimersByTimeAsync(500);
    expect(s.guardadas.get("b")?.opcion).toBe(2);
    otra.cerrar();
  });

  it("no pierde lo que cambia mientras un envío está en camino", async () => {
    const { s, nuevo } = escenario(); const m = nuevo(); await m.cargar();
    s.demora = 1000; m.responder("a", 0); await vi.advanceTimersByTimeAsync(900);
    m.responder("a", 3); await vi.advanceTimersByTimeAsync(5000);
    expect(s.guardadas.get("a")?.opcion).toBe(3);
    expect(m.vista.pendientes).toBe(0);
    m.cerrar();
  });

  it("si entrega sin internet, la entrega sale al volver", async () => {
    const { s, disco, nuevo } = escenario(); const m = nuevo(); await m.cargar();
    s.red = false; m.responder("a", 1); await m.entregar(); await vi.advanceTimersByTimeAsync(3000);
    expect(m.vista.fase).toBe("entregando");
    s.red = true; m.volvioLaRed(); await vi.advanceTimersByTimeAsync(500);
    expect(s.entregado).toBe(true);
    expect(s.guardadas.get("a")?.opcion).toBe(1);
    expect(m.vista).toMatchObject({ fase: "entregado", destino: "/resultado/int" });
    expect(disco.size).toBe(0);
  });

  it("atrasar la hora del celular no regala tiempo", async () => {
    const { nuevo } = escenario(); const m = nuevo(); await m.cargar();
    await vi.advanceTimersByTimeAsync(5000);
    const antes = m.restante();
    vi.setSystemTime(T0 - 3_600_000);
    expect(m.restante()).toBeLessThanOrEqual(antes);
    m.cerrar();
  });

  it("si llega un poco antes de la hora, insiste solo", async () => {
    const { s, nuevo } = escenario(); s.temprano = 2; const m = nuevo();
    const carga = m.cargar(); await vi.advanceTimersByTimeAsync(2100); await carga;
    expect(m.vista.fase).toBe("rindiendo");
    m.cerrar();
  });

  it("sin nada guardado y sin internet explica qué pasa", async () => {
    const { s, nuevo } = escenario(); s.red = false; const m = nuevo(); await m.cargar();
    expect(m.vista.fase).toBe("error");
    expect(m.vista.error).toContain("Para empezar el examen hace falta internet");
  });
});
