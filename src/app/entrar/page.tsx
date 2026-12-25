import type { Metadata } from "next";
import Link from "next/link";
import { asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { publico } from "@/db/cliente";
import { institutos } from "@/db/esquema";
import { sesionActual } from "@/servidor/sesion";
import { probarComoAlumno, probarComoDocente } from "../acciones";
import s from "./entrar.module.css";
import { Formulario } from "./Formulario";

export const metadata: Metadata = { title: "Entrar en Cupo" };
export const dynamic = "force-dynamic";

export default async function Entrar() {
  const ses = await sesionActual();
  if (ses) redirect(ses.rol === "docente" ? "/panel" : "/alumno");
  const lista = await publico.select({ slug: institutos.slug, nombre: institutos.nombre }).from(institutos).orderBy(asc(institutos.nombre));
  return (
    <main className={s.pagina}>
      <div className={s.lado}>
        <Link href="/" className={s.marca}>Cup<i /></Link>
        <h1>Entrar</h1>
        <Formulario institutos={lista} />
      </div>
      <video className={s.video} src="/media/mesa-desde-arriba.mp4" poster="/media/mesa-desde-arriba.webp" autoPlay muted loop playsInline aria-hidden="true" />
        {process.env.DEMO !== "0" && (
          <div className={s.prueba}>
            <h2>Solo quiero probar</h2>
            <p>No hace falta cuenta. Los datos son inventados.</p>
            <div className="fila-botones">
              <form action={probarComoAlumno}><button className="boton lapiz">Probar como alumno</button></form>
              <form action={probarComoDocente}><button className="boton claro">Probar como docente</button></form>
            </div>
          </div>
        )}
    </main>
  );
}
