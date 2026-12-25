"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { MateriaConteo } from "@/servidor/banco";
import type { DatosFacultad } from "@/servidor/simulacros";
import { guardar } from "./acciones";
import { aCantidades, aPlan, CamposRegla, Plan } from "./Plan";

export function Formato({ id, inicial, arbol }: { id: string | null; inicial: DatosFacultad; arbol: MateriaConteo[] }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [cantidades, setCantidades] = useState(aCantidades(inicial.plan));
  const [mensaje, setMensaje] = useState<{ mal: boolean; texto: string } | null>(null);
  const [espera, empezar] = useTransition();
  const poner = (c: Partial<DatosFacultad>) => { setD((x) => ({ ...x, ...c })); setMensaje(null); };
  const enviar = () => empezar(async () => {
    try {
      const r = await guardar(id, { ...d, plan: aPlan(cantidades) });
      if (!r.bien) return setMensaje({ mal: true, texto: r.error });
      if (!id) return router.push("/panel/facultades");
      setMensaje({ mal: false, texto: "Formato guardado. Los simulacros ya creados no cambian." });
      router.refresh();
    } catch {
      setMensaje({ mal: true, texto: "No se pudo guardar. Revisa tu internet e intenta otra vez." });
    }
  });
  return (
    <form className="bloque formulario" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <label className="campo"><span>Facultad</span><input value={d.nombre} maxLength={80} required onChange={(e) => poner({ nombre: e.target.value })} /></label>
      <CamposRegla valor={d} alCambiar={poner} />
      <Plan arbol={arbol} valor={cantidades} alCambiar={(c) => { setCantidades(c); setMensaje(null); }} />
      {mensaje && <p className={`aviso ${mensaje.mal ? "mal" : ""}`} role={mensaje.mal ? "alert" : "status"}>{mensaje.texto}</p>}
      <div className="fila-botones"><button className="boton" disabled={espera}>{espera ? "Guardando" : "Guardar formato"}</button></div>
    </form>
  );
}
