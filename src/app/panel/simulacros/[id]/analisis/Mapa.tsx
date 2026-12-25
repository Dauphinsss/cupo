"use client";
import { useState } from "react";
import type { Lectura } from "@/dominio/analisis";
import s from "../simulacro.module.css";

type Punto = { id: string; codigo: string; x: number; y: number; lectura: Lectura; titulo: string };
const W = 620, H = 340, IZQ = 52, ABAJO = 58, ARRIBA = 14, DER = 14;

/** Cada círculo es una pregunta. Arriba, las que separan bien; a la derecha, las más fáciles. */
export function Mapa({ puntos }: { puntos: Punto[] }) {
  const [activo, setActivo] = useState<Punto | null>(null);
  const minimo = Math.min(-20, ...puntos.map((p) => Math.floor(p.y / 20) * 20));
  const X = (v: number) => IZQ + (v / 100) * (W - IZQ - DER);
  const Y = (v: number) => ARRIBA + ((100 - v) / (100 - minimo)) * (H - ARRIBA - ABAJO);
  const marcas = Array.from({ length: (100 - minimo) / 20 + 1 }, (_, i) => minimo + i * 20).filter((v) => v % 40 === 0 || v === 20);
  // Las que caen en el mismo sitio se corren un poco para que se vean todas.
  const ocupados = new Map<string, number>();
  const lugares = puntos.map((p) => { const k = `${Math.round(p.x / 3)}/${Math.round(p.y / 5)}`; const n = ocupados.get(k) ?? 0; ocupados.set(k, n + 1); return { p, cx: X(p.x) + n * 11, cy: Y(p.y) }; });
  return (
    <div className={s.mapa}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Mapa de preguntas: acierto en horizontal y separación en vertical">
        <rect x={IZQ} y={Y(100)} width={W - IZQ - DER} height={Y(20) - Y(100)} fill="#dcf2e1" />
        <text x={IZQ + 12} y={Y(100) + 22} style={{ fontWeight: 700, fill: "#0b7a55" }}>Zona buena</text>
        {marcas.map((v) => <g key={v}><line x1={IZQ} x2={W - DER} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? "#9db5a9" : "#dbe8df"} strokeWidth={v === 0 ? 2 : 1} /><text x={IZQ - 9} y={Y(v) + 5} textAnchor="end">{v < 0 ? `−${-v}` : v}</text></g>)}
        {[0, 25, 50, 75, 100].map((v) => <text key={v} x={X(v)} y={H - ABAJO + 25} textAnchor="middle">{v}</text>)}
        <text x={(IZQ + W - DER) / 2} y={H - 4} textAnchor="middle">Acierto, de cada 100 alumnos</text>
        {lugares.map(({ p, cx, cy }) => {
          const color = p.lectura === "revisar" ? "#d3223a" : p.lectura === "no-separa" ? "#ffc531" : p.lectura === "sirve" ? "#0b7a55" : "#fff";
          return (
            <a key={p.id} href={`#${p.codigo}`} aria-label={`${p.codigo}: acierto ${p.x}, separación ${p.y}. ${p.titulo}`} onPointerEnter={() => setActivo(p)} onPointerLeave={() => setActivo(null)} onFocus={() => setActivo(p)} onBlur={() => setActivo(null)}>
              <circle cx={cx} cy={cy} r="14" fill="transparent" />
              <circle className={s.punto} cx={cx} cy={cy} r={activo?.id === p.id ? 10 : 7.5} fill={color} stroke={p.lectura === "sirve" || p.lectura === "revisar" ? "#fff" : "#1b2422"} strokeWidth="2" />
              {p.lectura === "revisar" && <path d={`M${cx - 4} ${cy + 4}L${cx + 4} ${cy - 4}`} stroke="#fff" strokeWidth="2.5" />}
            </a>
          );
        })}
      </svg>
      {activo && (
        <div className={s.globo} style={{ left: `clamp(100px, ${(X(activo.x) / W) * 100}%, calc(100% - 100px))`, top: `${((Y(activo.y) - 14) / H) * 100}%` }}>
          <strong>{activo.codigo}. {activo.titulo}</strong>
          <span>Acierto {activo.x} %, separación {activo.y > 0 ? "+" : ""}{activo.y < 0 ? `−${-activo.y}` : activo.y}</span>
        </div>
      )}
    </div>
  );
}
