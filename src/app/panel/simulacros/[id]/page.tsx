import { abrirSimulacro } from "./datos";
import { Sala } from "./Sala";

export default async function PaginaSala({ params }: PageProps<"/panel/simulacros/[id]">) {
  const { sim } = await abrirSimulacro((await params).id);
  return <Sala id={sim.id} programado={sim.modo === "programado"} abre={sim.abre.getTime()} cierra={sim.cierra?.getTime() ?? null} />;
}
