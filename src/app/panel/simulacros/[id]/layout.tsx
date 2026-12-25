import type { Metadata } from "next";
import Link from "next/link";
import { fechaLarga, horaDe, numero } from "@/dominio/formato";
import { abrirSimulacro } from "./datos";
import { Pestanas } from "./Pestanas";
import s from "./simulacro.module.css";

export async function generateMetadata({ params }: LayoutProps<"/panel/simulacros/[id]">): Promise<Metadata> {
  return { title: (await abrirSimulacro((await params).id)).sim.titulo };
}

export default async function Simulacro({ children, params }: LayoutProps<"/panel/simulacros/[id]">) {
  const { sim } = await abrirSimulacro((await params).id);
  const mismoDia = sim.cierra && fechaLarga(sim.abre).split(",").slice(0, 2).join() === fechaLarga(sim.cierra).split(",").slice(0, 2).join();
  return (
    <>
      <div className={s.cabeza}>
        <Link href="/panel/simulacros" className={s.volver}>Todos los simulacros</Link>
        <h1>{sim.titulo}</h1>
        <p>
          {sim.facultad}. {sim.modo === "practica" ? "Práctica, siempre abierta." : !sim.cierra ? `Desde el ${fechaLarga(sim.abre)}.` : mismoDia ? `El ${fechaLarga(sim.abre)} a ${horaDe(sim.cierra)}.` : `Del ${fechaLarga(sim.abre)} al ${fechaLarga(sim.cierra)}.`}{" "}
          {sim.total} preguntas en {sim.minutos} minutos{sim.puntosIncorrecta > 0 ? `, y cada incorrecta resta ${numero(sim.puntosIncorrecta)}` : ""}.
        </p>
      </div>
      <Pestanas base={`/panel/simulacros/${sim.id}`} />
      {children}
    </>
  );
}
