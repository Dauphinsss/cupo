import { Facultades } from "@/portada/Facultades";
import { Formula } from "@/portada/Formula";
import { ProveedorMovimiento } from "@/portada/movimiento";
import { Portada, type PreguntaMuestra } from "@/portada/Portada";
import { Analisis, Cierre, Corte, Resultado, Sala } from "@/portada/secciones";

const preguntas: PreguntaMuestra[] = [
  {
    materia: "Física",
    enunciado: <>Un auto parte del reposo y acelera a <Formula>{"3\\ \\text{m/s}^2"}</Formula>. ¿Qué distancia recorre en 4 segundos?</>,
    opciones: ["12 m", "24 m", "36 m", "48 m"],
    correcta: 1,
  },
  {
    materia: "Matemáticas",
    enunciado: <>Si <Formula>{"\\log_2 x + \\log_2 (x-2) = 3"}</Formula>, ¿cuánto vale <Formula>x</Formula>?</>,
    opciones: ["2", "3", "4", "6"],
    correcta: 2,
  },
  {
    materia: "Química",
    enunciado: <>¿Cuántos moles hay en 90 g de agua, si la masa molar del <Formula>{"\\text{H}_2\\text{O}"}</Formula> es 18 g/mol?</>,
    opciones: ["2 mol", "3 mol", "4 mol", "5 mol"],
    correcta: 3,
  },
  {
    materia: "Biología",
    enunciado: <>¿En qué organelo se produce la mayor parte del ATP de una célula animal?</>,
    opciones: ["Mitocondria", "Ribosoma", "Lisosoma", "Núcleo"],
    correcta: 0,
  },
];

export default function Pagina() {
  return (
    <ProveedorMovimiento>
      <Portada preguntas={preguntas} />
      <main>
        <Corte />
        <Resultado
          explicaciones={[
            { materia: "Física", numero: 27, texto: <>Partió del reposo, así que <Formula>{"d = \\tfrac{1}{2}at^2 = \\tfrac{1}{2}\\cdot 3\\cdot 4^2 = 24\\ \\text{m}"}</Formula>. Marcaste 48 m porque faltó multiplicar por un medio.</> },
            { materia: "Matemáticas", numero: 8, texto: <>De <Formula>{"x(x-2)=8"}</Formula> salen 4 y −2. El −2 se descarta, porque no hay logaritmo de un número negativo.</> },
            { materia: "Química", numero: 45, texto: <><Formula>{"n = \\dfrac{90\\ \\text{g}}{18\\ \\text{g/mol}} = 5\\ \\text{mol}"}</Formula>. Dividiste entre 30, que no es la masa molar del agua.</> },
          ]}
        />
        <Facultades />
        <Sala />
        <Analisis />
        <Cierre />
      </main>
    </ProveedorMovimiento>
  );
}
