"use client";
import s from "./aviso.module.css";

export default function Fallo({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={s.pagina}>
      <h1>Algo falló de nuestro lado</h1>
      <p>Prueba otra vez. Si estabas en un examen, tus respuestas siguen guardadas en este dispositivo.</p>
      <button className="boton" type="button" onClick={reset}>Intentar de nuevo</button>
    </main>
  );
}
