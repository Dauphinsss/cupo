import { exigir } from "@/servidor/sesion";
import { Marco, MENU_ALUMNO } from "@/ui/Marco";

export default async function Alumno({ children }: { children: React.ReactNode }) {
  return <Marco sesion={await exigir("alumno")} enlaces={MENU_ALUMNO}>{children}</Marco>;
}
