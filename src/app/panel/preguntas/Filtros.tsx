"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { MateriaConteo } from "@/servidor/banco";
import s from "../panel.module.css";

export function Filtros({ arbol, q, materia, tema, archivadas }: { arbol: MateriaConteo[]; q: string; materia: string; tema: string; archivadas: boolean }) {
  const router = useRouter();
  const [espera, empezar] = useTransition();
  const [m, setM] = useState(materia || arbol.find((x) => x.temas.some((t) => t.id === tema))?.id || "");
  const ir = (f: HTMLFormElement) => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(f)) if (v) p.set(k, String(v));
    empezar(() => router.push(`/panel/preguntas${p.size ? `?${p}` : ""}`, { scroll: false }));
  };
  // Funciona también sin JavaScript: es un formulario común que filtra al enviarse.
  return (
    <form action="/panel/preguntas" className={s.filtros} aria-busy={espera} onSubmit={(e) => { e.preventDefault(); ir(e.currentTarget); }}>
      <label className="campo"><span>Buscar</span><input name="q" type="search" defaultValue={q} placeholder="Palabra o código" /></label>
      <label className="campo"><span>Materia</span>
        <select name="materia" value={m} onChange={(e) => { setM(e.target.value); const f = e.currentTarget.form!; (f.elements.namedItem("tema") as HTMLSelectElement).value = ""; ir(f); }}>
          <option value="">Todas</option>
          {arbol.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
        </select>
      </label>
      <label className="campo"><span>Tema</span>
        <select name="tema" defaultValue={tema} onChange={(e) => ir(e.currentTarget.form!)}>
          <option value="">Todos</option>
          {arbol.filter((x) => !m || x.id === m).map((x) => (
            <optgroup key={x.id} label={x.nombre}>{x.temas.map((t) => <option key={t.id} value={t.id}>{t.nombre} ({t.disponibles})</option>)}</optgroup>
          ))}
        </select>
      </label>
      <label className={s.casilla}><input type="checkbox" name="archivadas" value="1" defaultChecked={archivadas} onChange={(e) => ir(e.currentTarget.form!)} />Ver archivadas</label>
      <button className="boton chico">Buscar</button>
    </form>
  );
}
