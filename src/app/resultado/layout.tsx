import { exigir } from "@/servidor/sesion";
import { Marco } from "@/ui/Marco";

export default async function Alumno({ children }: { children: React.ReactNode }) {
  const s = await exigir("alumno");
  return <Marco sesion={s} enlaces={[["/alumno", "Simulacros"], ["/repaso", "Repaso"]]}>{children}</Marco>;
}
