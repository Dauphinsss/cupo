import s from "./burbuja.module.css";

/** El círculo de la hoja de respuestas. Al marcarlo, el lápiz lo raya hasta llenarlo. */
export function Burbuja({
  letra,
  llena = false,
  tono = "grafito",
  className = "",
}: {
  letra?: string;
  llena?: boolean;
  tono?: "grafito" | "bien" | "mal" | "lapiz";
  className?: string;
}) {
  return (
    <span className={`${s.burbuja} ${s[tono]} ${llena ? s.llena : ""} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 40 40">
        <circle className={s.aro} cx="20" cy="20" r="17" />
        {letra && <text x="20" y="21" className={s.letra}>{letra}</text>}
        <g className={s.recorte}>
          <path className={s.trazo} pathLength={1} d="M3 12 L15 2 M2 20 L23 1 M2 27 L31 2 M4 32 L36 6 M8 36 L39 12 M13 39 L39 19 M20 40 L39 27 M27 40 L38 33 M2 24 L27 1 M6 35 L38 9 M16 40 L40 23" />
        </g>
      </svg>
    </span>
  );
}
