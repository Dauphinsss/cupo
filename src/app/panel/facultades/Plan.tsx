"use client";
import { plural } from "@/dominio/formato";
import type { MateriaConteo } from "@/servidor/banco";
import s from "../panel.module.css";

export type Cantidades = Record<string, number>;
export const aCantidades = (plan: { temaId: string; cantidad: number }[]): Cantidades => Object.fromEntries(plan.map((p) => [p.temaId, p.cantidad]));
export const aPlan = (c: Cantidades) => Object.entries(c).map(([temaId, cantidad]) => ({ temaId, cantidad })).filter((x) => x.cantidad > 0);
const suma = (c: Cantidades, ids: string[]) => ids.reduce((n, id) => n + (c[id] || 0), 0);

export function Plan({ arbol, valor, alCambiar }: { arbol: MateriaConteo[]; valor: Cantidades; alCambiar: (c: Cantidades) => void }) {
  const total = suma(valor, arbol.flatMap((m) => m.temas.map((t) => t.id)));
  return (
    <fieldset className={s.plan}>
      <legend>Preguntas por tema</legend>
      <p role="status" className={s.total}>El examen tendrá {plural(total, "pregunta", "preguntas")}.</p>
      <div className={s.planMaterias}>
        {arbol.map((m) => (
          <div key={m.id} className={s.planMateria}>
            <h3><span>{m.nombre}</span> <span>{suma(valor, m.temas.map((t) => t.id))}</span></h3>
            {m.temas.map((t) => {
              const pide = valor[t.id] || 0;
              const falta = pide > t.disponibles;
              return (
                <label key={t.id} data-falta={falta}>
                  <span>{t.nombre}<small>{falta ? `Solo hay ${t.disponibles}` : `Hay ${t.disponibles}`}</small></span>
                  <input type="number" inputMode="numeric" min={0} max={200} step={1} value={Number.isNaN(valor[t.id]) ? "" : pide} aria-invalid={falta} onChange={(e) => alCambiar({ ...valor, [t.id]: e.target.valueAsNumber })} />
                </label>
              );
            })}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export type Regla = { minutos: number; puntosCorrecta: number; puntosIncorrecta: number; notaMinima: number };
const mostrar = (n: number) => (Number.isNaN(n) ? "" : n);

export function CamposRegla({ valor, alCambiar }: { valor: Regla; alCambiar: (r: Partial<Regla>) => void }) {
  return (
    <div className={s.trio}>
      <label className="campo"><span>Minutos</span><input type="number" min={1} max={600} step={1} required value={mostrar(valor.minutos)} onChange={(e) => alCambiar({ minutos: e.target.valueAsNumber })} /></label>
      <label className="campo"><span>Puntos por correcta</span><input type="number" min={0.01} max={100} step="any" required value={mostrar(valor.puntosCorrecta)} onChange={(e) => alCambiar({ puntosCorrecta: e.target.valueAsNumber })} /></label>
      <label className="campo"><span>Resta por incorrecta</span><input type="number" min={0} max={100} step="any" required value={mostrar(valor.puntosIncorrecta)} onChange={(e) => alCambiar({ puntosIncorrecta: e.target.valueAsNumber })} /></label>
      <label className="campo"><span>Nota mínima</span><input type="number" min={1} max={100} step={1} required value={mostrar(valor.notaMinima)} onChange={(e) => alCambiar({ notaMinima: e.target.valueAsNumber })} /></label>
    </div>
  );
}
