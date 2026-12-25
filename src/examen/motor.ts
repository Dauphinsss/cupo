import { versionDe, type EnVersion } from "@/dominio/mezcla";
import { LATIDO_MS } from "@/dominio/reloj";
import type { PreguntaExamen } from "@/servidor/contenido";
import type { Cambio, Guardado, Inicio } from "@/servidor/intentos";

/**
 * Lleva el examen en el navegador. Cada respuesta se guarda primero en el dispositivo y después se envía.
 * No depende de React: así se puede probar solo.
 */
export type Guardada = { inicio: Inicio; preguntas: PreguntaExamen[]; respuestas: Cambio[]; pendientes: string[]; entregando: boolean; hora: { servidor: number; local: number } };
export type Almacen = { leer(simulacroId: string): Promise<Guardada | undefined>; escribir(simulacroId: string, g: Guardada): Promise<void>; borrar(simulacroId: string): Promise<void> };
export type Conexion = "guardado" | "guardando" | "sin-conexion";
export type Vista = {
  fase: "cargando" | "rindiendo" | "entregando" | "entregado" | "error";
  titulo: string;
  preguntas: EnVersion<PreguntaExamen>[];
  respuestas: ReadonlyMap<string, Cambio>;
  actual: number;
  conexion: Conexion;
  pendientes: number;
  error: string | null;
  destino: string | null;
};

type Red = typeof fetch;
class SinRed extends Error {}
class Rechazo extends Error { constructor(public estado: number, m: string, public codigo?: string) { super(m); } }

const ESPERAS = [1000, 2000, 4000, 8000, 15000];

export class MotorExamen {
  vista: Vista = { fase: "cargando", titulo: "", preguntas: [], respuestas: new Map(), actual: 0, conexion: "guardado", pendientes: 0, error: null, destino: null };
  private oyentes = new Set<() => void>();
  private inicio!: Inicio;
  private crudas: PreguntaExamen[] = [];
  private respuestas = new Map<string, Cambio>();
  private pendientes = new Set<string>();
  private hora = { servidor: Date.now(), local: Date.now(), marcha: performance.now() };
  private temporizador: ReturnType<typeof setTimeout> | undefined;
  private enviando = false;
  private fallos = 0;
  private entregando = false;
  private desde = performance.now();
  private cerrado = false;
  private escritura: Promise<void> = Promise.resolve();

  constructor(private simulacroId: string, private almacen: Almacen, private red: Red = (...a) => fetch(...a)) {}

  oir = (f: () => void) => { this.oyentes.add(f); return () => void this.oyentes.delete(f); };
  leer = () => this.vista;
  private emitir(c: Partial<Vista> = {}) {
    this.vista = { ...this.vista, pendientes: this.pendientes.size, ...c };
    for (const f of this.oyentes) f();
  }

  async cargar() {
    const local = await this.almacen.leer(this.simulacroId).catch(() => undefined);
    try {
      const t = performance.now();
      const r = await this.pedirInicio();
      if ("entregadoId" in r) return await this.terminar(r.entregadoId);
      this.inicio = r;
      this.ajustarHora(r.ahora, t);
      for (const x of r.respuestas) this.respuestas.set(x.preguntaId, x);
      if (local?.inicio.intentoId === r.intentoId) this.sumarLocales(local);
      this.crudas = local?.inicio.intentoId === r.intentoId && local.inicio.version === r.version ? local.preguntas : await this.bajarContenido();
    } catch (e) {
      if (!(e instanceof SinRed) || !local) {
        this.emitir({ fase: "error", error: e instanceof SinRed ? "No hay internet. Para empezar el examen hace falta internet; después puedes seguir sin él." : (e as Error).message });
        return;
      }
      // Recargó la página sin internet: sigue con lo que está en el dispositivo.
      this.inicio = local.inicio;
      this.crudas = local.preguntas;
      this.hora = { ...local.hora, marcha: performance.now() - Math.max(0, Date.now() - local.hora.local) };
      this.sumarLocales(local);
      this.fallos = 1;
    }
    for (const p of this.crudas) if (p.imagen && typeof Image !== "undefined") new Image().src = p.imagen;
    this.desde = performance.now();
    this.emitir({ fase: this.entregando ? "entregando" : "rindiendo", titulo: this.inicio.titulo, preguntas: versionDe(this.crudas, this.inicio.semilla, this.inicio.mezclar), respuestas: new Map(this.respuestas), conexion: this.fallos ? "sin-conexion" : "guardado" });
    await this.persistir();
    this.programar(this.pendientes.size || this.entregando ? 50 : LATIDO_MS);
  }

  /** Si el reloj del celular se adelantó un poco, el servidor contesta «todavía no»: se espera y se insiste. */
  private async pedirInicio() {
    for (let i = 0; ; i++) {
      try {
        return await this.pedir<Inicio | { entregadoId: string }>(`/api/simulacros/${this.simulacroId}/empezar`, { method: "POST" });
      } catch (e) {
        if (!(e instanceof Rechazo) || e.codigo !== "temprano" || i >= 5) throw e;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }

  private sumarLocales(l: Guardada) {
    for (const x of l.respuestas) if ((this.respuestas.get(x.preguntaId)?.secuencia ?? -1) < x.secuencia) this.respuestas.set(x.preguntaId, x);
    for (const id of l.pendientes) this.pendientes.add(id);
    this.entregando = l.entregando;
  }

  private async bajarContenido() {
    const url = `/api/simulacros/${this.simulacroId}/contenido?v=${this.inicio.version}&pase=${encodeURIComponent(this.inicio.pase)}`;
    for (let i = 0; ; i++) {
      try {
        return await this.pedir<PreguntaExamen[]>(url);
      } catch (e) {
        if (!(e instanceof SinRed) || i >= 4) throw e;
        await new Promise((r) => setTimeout(r, ESPERAS[i]! * (0.5 + Math.random())));
      }
    }
  }

  /** Lo que marque más tiempo entre los dos relojes: uno se frena si el celular duerme y el otro se puede atrasar a mano. */
  ahora() {
    return this.hora.servidor + Math.max(performance.now() - this.hora.marcha, Date.now() - this.hora.local);
  }
  restante() { return this.inicio ? Math.max(0, this.inicio.limite - this.ahora()) : 0; }
  /** La hora del servidor llega con retraso: se le suma la mitad del viaje, hasta un segundo. */
  private ajustarHora(servidor: number, desde: number) { this.hora = { servidor: servidor + Math.min(1000, (performance.now() - desde) / 2), local: Date.now(), marcha: performance.now() }; }

  private cambiar(id: string, c: Partial<Cambio>) {
    const antes = this.respuestas.get(id) ?? { preguntaId: id, opcion: null, marcada: false, tiempoMs: 0, secuencia: 0 };
    this.respuestas.set(id, { ...antes, ...c, secuencia: Math.max(antes.secuencia + 1, Math.round(this.ahora())) });
    this.pendientes.add(id);
  }

  /** Suma a la pregunta actual el tiempo que estuvo a la vista. */
  private anotarTiempo() {
    const p = this.vista.preguntas[this.vista.actual];
    const paso = Math.round(performance.now() - this.desde);
    this.desde = performance.now();
    if (!p || paso < 400) return;
    this.cambiar(p.id, { tiempoMs: (this.respuestas.get(p.id)?.tiempoMs ?? 0) + paso });
  }
  pausarTiempo() { if (this.vista.fase === "rindiendo") { this.anotarTiempo(); this.avisar(); } }
  reanudarTiempo() { this.desde = performance.now(); }

  responder(id: string, opcion: number | null) {
    if (this.vista.fase !== "rindiendo") return;
    this.anotarTiempo();
    this.cambiar(id, { opcion });
    this.avisar();
  }
  marcar(id: string) {
    if (this.vista.fase !== "rindiendo") return;
    this.cambiar(id, { marcada: !this.respuestas.get(id)?.marcada });
    this.avisar();
  }
  ir(n: number) {
    if (n < 0 || n >= this.vista.preguntas.length || n === this.vista.actual) return;
    this.anotarTiempo();
    this.emitir({ actual: n });
    this.avisar();
  }

  private avisar() {
    this.emitir({ respuestas: new Map(this.respuestas), conexion: this.fallos ? "sin-conexion" : this.pendientes.size ? "guardando" : this.vista.conexion });
    void this.persistir();
    if (!this.fallos) this.programar(700);
  }

  private persistir() {
    const g: Guardada = { inicio: this.inicio, preguntas: this.crudas, respuestas: [...this.respuestas.values()], pendientes: [...this.pendientes], entregando: this.entregando, hora: { servidor: this.ahora(), local: Date.now() } };
    // En fila, para que una escritura vieja no termine después de una nueva.
    this.escritura = this.escritura.then(() => this.almacen.escribir(this.simulacroId, g)).catch(() => {});
    return this.escritura;
  }

  private programar(ms: number) {
    clearTimeout(this.temporizador);
    if (!this.cerrado) this.temporizador = setTimeout(() => void this.sincronizar(), ms);
  }

  /** Vuelve la señal: no espera al próximo intento. */
  volvioLaRed = () => { if (this.fallos) this.programar(Math.random() * 400); };
  seFueLaRed = () => { if (!this.fallos && this.vista.fase === "rindiendo") { this.fallos = 1; this.emitir({ conexion: "sin-conexion" }); this.programar(ESPERAS[1]!); } };

  async sincronizar(): Promise<void> {
    if (this.enviando || this.cerrado) return;
    this.enviando = true;
    clearTimeout(this.temporizador);
    const t = performance.now();
    const lote = [...this.pendientes].slice(0, 300).map((id) => this.respuestas.get(id)!);
    try {
      const opciones = { method: this.entregando ? "POST" : "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ cambios: lote }) };
      if (this.entregando) {
        await this.pedir(`/api/intentos/${this.inicio.intentoId}/entregar`, opciones);
        return await this.terminar(this.inicio.intentoId);
      }
      const r = await this.pedir<Guardado>(`/api/intentos/${this.inicio.intentoId}/respuestas`, opciones);
      this.fallos = 0;
      this.ajustarHora(r.ahora, t);
      this.inicio.limite = r.limite;
      if (r.estado !== "abierto") return await this.terminar(this.inicio.intentoId);
      // Si cambió mientras viajaba, sigue pendiente.
      for (const c of lote) if (this.respuestas.get(c.preguntaId)?.secuencia === c.secuencia) this.pendientes.delete(c.preguntaId);
      this.emitir({ conexion: this.pendientes.size ? "guardando" : "guardado" });
      void this.persistir();
      this.programar(this.pendientes.size ? 300 : LATIDO_MS);
    } catch (e) {
      if (e instanceof Rechazo && e.estado < 500 && e.estado !== 429) {
        this.emitir({ fase: "error", error: `${e.message} Tus respuestas siguen guardadas.` });
        return;
      }
      const espera = ESPERAS[Math.min(this.fallos, ESPERAS.length - 1)]!;
      this.fallos++;
      this.emitir({ conexion: "sin-conexion" });
      // Con algo de azar, para que no vuelvan todos en el mismo instante.
      this.programar(espera * (0.7 + Math.random() * 0.6));
    } finally {
      this.enviando = false;
    }
  }

  async entregar() {
    if (this.vista.fase !== "rindiendo") return;
    this.anotarTiempo();
    this.entregando = true;
    this.emitir({ fase: "entregando", respuestas: new Map(this.respuestas) });
    await this.persistir();
    this.programar(0);
  }

  private async terminar(intentoId: string) {
    this.cerrar();
    await this.escritura;
    await this.almacen.borrar(this.simulacroId).catch(() => {});
    this.emitir({ fase: "entregado", destino: `/resultado/${intentoId}` });
  }
  cerrar() { this.cerrado = true; clearTimeout(this.temporizador); }
  /** Deshace `cerrar` cuando la pantalla vuelve a montarse. */
  reanudar() {
    if (!this.cerrado || this.vista.fase === "entregado") return;
    this.cerrado = false;
    if (this.vista.fase === "rindiendo" || this.vista.fase === "entregando") this.programar(50);
  }

  private async pedir<T>(url: string, o?: RequestInit): Promise<T> {
    let r: Response;
    try {
      r = await this.red(url, { ...o, signal: AbortSignal.timeout(12_000) });
    } catch {
      throw new SinRed();
    }
    const d = await r.json().catch(() => null);
    if (!r.ok) throw new Rechazo(r.status, d?.error ?? "No pudimos abrirlo. Intenta otra vez en un momento.", d?.codigo);
    if (d === null) throw new SinRed();
    return d as T;
  }
}
