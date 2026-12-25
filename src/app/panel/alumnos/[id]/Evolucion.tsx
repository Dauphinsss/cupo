"use client";
import { useState } from "react";
import s from "../alumnos.module.css";

export type Hito = { id: string; titulo: string; fecha: string; porcentaje: number; detalle: string };
const W = 640, H = 320, IZQ = 58, DER = 34, ARRIBA = 40, ABAJO = 38;

export function Evolucion({ hitos }: { hitos: Hito[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const X = (i: number) => (hitos.length === 1 ? (IZQ + W - DER) / 2 : IZQ + 14 + (i / (hitos.length - 1)) * (W - IZQ - DER - 28));
  const Y = (v: number) => ARRIBA + ((100 - v) / 100) * (H - ARRIBA - ABAJO);
  const h = activo === null ? undefined : hitos[activo];
  return (
    <div className={s.grafico}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Porcentaje de correctas: ${hitos.map((x) => `${x.titulo}, ${x.porcentaje} %`).join("; ")}`}>
        {[0, 50, 100].map((v) => <g key={v}><line x1={IZQ} x2={W - DER} y1={Y(v)} y2={Y(v)} stroke={v ? "#dbe8df" : "#9db5a9"} strokeWidth={v ? 1 : 2} /><text x={IZQ - 9} y={Y(v) + 5} textAnchor="end">{v} %</text></g>)}
        <polyline points={hitos.map((x, i) => `${X(i)},${Y(x.porcentaje)}`).join(" ")} fill="none" stroke="#0b7a55" strokeWidth="2.5" strokeLinejoin="round" />
        {hitos.map((x, i) => (
          <g key={x.id} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
            <rect x={X(i) - 24} y={0} width="48" height={H} fill="transparent" />
            <circle cx={X(i)} cy={Y(x.porcentaje)} r={activo === i ? 11 : 8} fill="#0b7a55" stroke="#fff" strokeWidth="2" />
            {(hitos.length <= 6 || i === 0 || i === hitos.length - 1) && <text x={X(i)} y={Y(x.porcentaje) - 16} textAnchor="middle" className={s.valor}>{x.porcentaje} %</text>}
            {(hitos.length <= 6 || i === 0 || i === hitos.length - 1) && <text x={X(i)} y={H - 8} textAnchor={hitos.length > 1 && i === hitos.length - 1 ? "end" : i === 0 && hitos.length > 1 ? "start" : "middle"}>{x.fecha}</text>}
          </g>
        ))}
      </svg>
      {h && activo !== null && (
        <div className={s.globo} style={{ left: `clamp(110px, ${(X(activo) / W) * 100}%, calc(100% - 110px))`, top: `${((Y(h.porcentaje) - 18) / H) * 100}%` }}><strong>{h.titulo}</strong><span>{h.detalle}</span></div>
      )}
    </div>
  );
}
