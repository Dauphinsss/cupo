import type { Metadata } from "next";
import { exigir } from "@/servidor/sesion";
import { Marca } from "./Marca";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Ajustes() {
  const s = await exigir("docente");
  return (
    <>
      <div className="entrada"><div><h1>Ajustes</h1><p>El nombre y el color aparecen en todas las pantallas de tus alumnos.</p></div></div>
      <Marca nombre={s.instituto.nombre} color={s.instituto.color} />
    </>
  );
}
