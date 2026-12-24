import Link from "next/link";
import { fechaLarga, numero, plural } from "@/dominio/formato";
import type { Estado, ResumenSimulacro } from "@/servidor/simulacros";
import s from "./panel.module.css";

const cuando = (x: ResumenSimulacro) => {
  if (x.estado === "proximo") return `Abre el ${fechaLarga(x.abre)}`;
  if (x.estado === "terminado") return `Cerró el ${fechaLarga(x.cierra!)}`;
  if (x.estado === "abierto") return x.cierra ? `Abierto hasta el ${fechaLarga(x.cierra)}` : "Abierto";
  return "Se puede rendir cuando sea, las veces que quiera";
};
const NOMBRES: Record<Estado, string> = { abierto: "Abierto", proximo: "Próximo", terminado: "Terminado", practica: "Práctica" };

export function Simulacro({ x }: { x: ResumenSimulacro }) {
  return (
    <li>
      <Link href={`/panel/simulacros/${x.id}`} className={s.simulacro} data-estado={x.estado} prefetch={false}>
        <span className={`etiqueta ${x.estado === "abierto" ? "bien" : x.estado === "proximo" ? "lapiz" : ""}`}>{NOMBRES[x.estado]}</span>
        <span className={s.simulacroTexto}>
          <strong>{x.titulo}</strong>
          <span>{x.facultad}, {plural(x.preguntas, "pregunta", "preguntas")} en {x.minutos} minutos</span>
          <span className="suave">{cuando(x)}</span>
        </span>
        <dl className={s.cifras}>
          {x.rindiendo > 0 && <div><dt>Rindiendo</dt><dd>{numero(x.rindiendo)}</dd></div>}
          <div><dt>Entregados</dt><dd>{numero(x.entregados)}</dd></div>
          {x.promedio !== null && <div><dt>Promedio</dt><dd>{numero(Math.round(x.promedio * 10) / 10)}</dd></div>}
        </dl>
      </Link>
    </li>
  );
}
