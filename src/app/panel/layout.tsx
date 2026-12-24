import { exigir } from "@/servidor/sesion";
import { Marco } from "@/ui/Marco";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const s = await exigir("docente");
  return (
    <Marco sesion={s} enlaces={[["/panel", "Inicio"], ["/panel/simulacros", "Simulacros"], ["/panel/preguntas", "Preguntas"], ["/panel/alumnos", "Alumnos"], ["/panel/ajustes", "Ajustes"]]}>
      {children}
    </Marco>
  );
}
