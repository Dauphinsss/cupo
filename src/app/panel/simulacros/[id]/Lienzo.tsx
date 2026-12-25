"use client";
import { useEffect, useRef, useState } from "react";
import type { EnSala } from "@/servidor/sala";
import s from "./simulacro.module.css";
import type { useSala } from "./useSala";

const GOLPE_MS = 650;

/** Reparte los círculos en el ancho: pocos alumnos, círculos grandes; muchos, chicos pero todos a la vista. */
function acomodar(n: number, ancho: number) {
  const alto = Math.max(220, Math.min(560, ancho * (ancho < 600 ? 1.5 : 0.42)));
  const lado = Math.max(9, Math.min(46, Math.sqrt((ancho * alto) / Math.max(1, n))));
  const columnas = Math.max(1, Math.floor(ancho / lado));
  return { columnas, lado: Math.min(46, ancho / columnas), filas: Math.ceil(n / columnas) };
}

export function Lienzo({ sala, filtro, senalado, alSenalar, describir }: {
  sala: ReturnType<typeof useSala>; filtro: ((a: EnSala) => boolean) | null; senalado: string | null; alSenalar: (id: string | null) => void; describir: (a: EnSala) => string;
}) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [ancho, setAncho] = useState(0);
  const { alumnos, movidos, total, version } = sala;
  const n = alumnos.current.size;
  const { columnas, lado, filas } = acomodar(n, ancho || 1000);

  useEffect(() => {
    if (!lienzo.current) return;
    const o = new ResizeObserver(([e]) => setAncho(Math.floor(e!.contentRect.width)));
    o.observe(lienzo.current.parentElement!);
    return () => o.disconnect();
  }, []);

  // Solo dibuja cuando algo cambió, y sigue mientras quede un golpe en marcha.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `version` avisa que cambió el mapa.
  useEffect(() => {
    const c = lienzo.current;
    if (!c || !ancho) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = ancho, H = Math.ceil(filas * lado);
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    const x = c.getContext("2d")!;
    const lista = [...alumnos.current.values()];
    const R = lado * 0.38;
    let cuadro = 0;
    const pintar = () => {
      const t = performance.now();
      let sigue = false;
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      x.clearRect(0, 0, W, H);
      const capas = [0, 1].map(() => ({ aros: new Path2D(), avance: new Path2D(), cortados: new Path2D(), listos: new Path2D() }));
      const golpes = new Path2D();
      let marca: [number, number] | null = null;
      lista.forEach((a, i) => {
        const cx = ((i % columnas) + 0.5) * lado, cy = (Math.floor(i / columnas) + 0.5) * lado;
        const capa = capas[filtro && !filtro(a) ? 1 : 0]!;
        const punto = (p: Path2D, r: number) => { p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, 6.2832); };
        const hace = (t - (movidos.current.get(a.id) ?? -1e9)) / GOLPE_MS;
        if (hace < 1 && !quieto) { sigue = true; punto(golpes, R * (1 + 0.32 * Math.sin(hace * Math.PI))); }
        if (a.estado === "entregado") punto(capa.listos, R);
        else if (a.estado === "sin-senal") punto(capa.cortados, R);
        else {
          punto(capa.aros, R);
          // El área crece con lo respondido; quien recién empieza ya muestra un punto.
          if (a.estado === "rindiendo") punto(capa.avance, R * (0.2 + 0.66 * Math.sqrt(total ? a.n / total : 0)));
        }
        if (a.id === senalado) marca = [cx, cy];
      });
      x.lineWidth = Math.max(1.2, lado * 0.075);
      x.strokeStyle = "rgb(243 251 244 / 0.5)";
      x.stroke(golpes);
      capas.forEach((p, i) => {
        x.globalAlpha = i ? 0.22 : 1;
        x.strokeStyle = "#5c9c8a"; x.stroke(p.aros);
        x.fillStyle = "#f3fbf4"; x.fill(p.avance);
        x.fillStyle = "#ffc531"; x.fill(p.cortados);
        x.fillStyle = "#4fd39a"; x.fill(p.listos);
      });
      x.globalAlpha = 1;
      if (lado >= 16) {
        // Una raya en los que perdieron la señal: no depende solo del color.
        x.strokeStyle = "#0f3a33"; x.lineWidth = lado * 0.1;
        lista.forEach((a, i) => { if (a.estado !== "sin-senal") return; const cx = ((i % columnas) + 0.5) * lado, cy = (Math.floor(i / columnas) + 0.5) * lado; x.beginPath(); x.moveTo(cx - R * 0.45, cy + R * 0.45); x.lineTo(cx + R * 0.45, cy - R * 0.45); x.stroke(); });
      }
      if (marca) { x.beginPath(); x.arc(marca[0], marca[1], Math.max(R * 1.3, 8), 0, 6.2832); x.lineWidth = 3; x.strokeStyle = "#fff"; x.stroke(); }
      if (sigue) cuadro = requestAnimationFrame(pintar);
    };
    cuadro = requestAnimationFrame(pintar);
    return () => cancelAnimationFrame(cuadro);
  }, [version, ancho, columnas, lado, filas, total, filtro, senalado, alumnos, movidos]);

  const en = (e: React.PointerEvent) => {
    const r = lienzo.current!.getBoundingClientRect();
    // En monitores grandes la página está ampliada: se pasa de píxeles de pantalla a los del dibujo.
    const k = (ancho || r.width) / r.width;
    const col = Math.floor(((e.clientX - r.left) * k) / lado), fila = Math.floor(((e.clientY - r.top) * k) / lado);
    return col >= 0 && col < columnas && fila >= 0 ? ([...alumnos.current.keys()][fila * columnas + col] ?? null) : null;
  };
  const elegido = senalado ? alumnos.current.get(senalado) : undefined;
  const lugar = elegido ? [...alumnos.current.keys()].indexOf(elegido.id) : -1;

  return (
    <div className={s.lienzo}>
      <canvas ref={lienzo} style={{ height: Math.ceil(filas * lado) }} aria-hidden="true"
        onPointerMove={(e) => { if (e.pointerType === "mouse") alSenalar(en(e)); }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") alSenalar(null); }}
        onClick={(e) => { const id = en(e as unknown as React.PointerEvent); alSenalar(id === senalado && !matchMedia("(hover: hover)").matches ? null : id); }} />
      {elegido && (
        <div className={s.globo} style={{ left: `clamp(96px, ${((lugar % columnas) + 0.5) * lado}px, calc(100% - 96px))`, top: Math.floor(lugar / columnas) * lado - 6 }}>
          <strong>{elegido.nombre}</strong>
          <span>{describir(elegido)}</span>
        </div>
      )}
    </div>
  );
}
