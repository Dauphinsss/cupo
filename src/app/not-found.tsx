import Link from "next/link";
import { Burbuja } from "@/portada/Burbuja";
import s from "./aviso.module.css";

export default function NoExiste() {
  return (
    <main className={s.pagina}>
      <div className={s.fila} aria-hidden="true">{[..."ABCDE"].map((l) => <Burbuja key={l} letra={l} />)}</div>
      <h1>Esta página quedó en blanco</h1>
      <p>El enlace no existe o ya no tienes acceso.</p>
      <Link className="boton" href="/entrar">Ir a mis simulacros</Link>
    </main>
  );
}
