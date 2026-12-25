import { materia } from "./base";
const R = String.raw;
const m = materia("Química");
const { con, num } = m;

const N = "Nomenclatura";
con(N, R`¿Cómo se llama el compuesto $\text{Fe}_2\text{O}_3$?`, ["Óxido de hierro (III)", "Óxido de hierro (II)", "Hidróxido férrico", "Peróxido de hierro"], R`Son tres oxígenos con $-2$, que suman $-6$. Cada hierro aporta $+3$.`);
con(N, "¿Cuál es la fórmula del hidróxido de calcio?", [R`$\text{Ca(OH)}_2$`, R`$\text{CaOH}$`, R`$\text{CaO}$`, R`$\text{Ca}_2\text{OH}$`], R`El calcio tiene $+2$ y cada grupo $\text{OH}$ tiene $-1$: hacen falta dos.`);
con(N, R`¿Qué tipo de compuesto es el $\text{H}_2\text{SO}_4$?`, ["Ácido oxácido", "Ácido hidrácido", "Hidróxido", "Óxido"], "Lleva hidrógeno, un no metal y oxígeno. Los hidrácidos no tienen oxígeno.");
con(N, R`¿Cómo se llama la sal $\text{Na}_2\text{SO}_4$?`, ["Sulfato de sodio", "Sulfuro de sodio", "Sulfito de sodio", "Bisulfato de sodio"], "Viene del ácido sulfúrico, y la terminación «ico» cambia a «ato». El sulfuro no lleva oxígeno.");
con(N, "¿Cuál de estas fórmulas corresponde a un peróxido?", [R`$\text{H}_2\text{O}_2$`, R`$\text{H}_2\text{O}$`, R`$\text{CO}_2$`, R`$\text{MgO}$`], R`En los peróxidos dos oxígenos están unidos entre sí, y cada uno tiene número de oxidación $-1$.`);

const A = "Estructura atómica";
num(A, "Un átomo tiene número atómico 17 y número de masa 35. ¿Cuántos neutrones tiene?", [18, 17, 35, 52], "", () => 35 - 17, R`Neutrones $= A - Z = 35 - 17 = 18$.`);
num(A, R`El calcio tiene número atómico 20. ¿Cuántos electrones tiene el ion $\text{Ca}^{2+}$?`, [18, 20, 22, 2], "", () => 20 - 2, "La carga 2+ indica que perdió dos electrones: quedan 18.");
con(A, "¿Cuál es la configuración electrónica del sodio, de número atómico 11?", [R`$1s^2\,2s^2\,2p^6\,3s^1$`, R`$1s^2\,2s^2\,2p^7$`, R`$1s^2\,2s^2\,2p^5\,3s^2$`, R`$1s^2\,2s^2\,3s^2\,3p^5$`], R`Se llenan en orden: 2, 2 y 6 electrones, y el que sobra va a $3s$. En $2p$ caben 6 como máximo.`);
con(A, "¿Qué tipo de enlace une al sodio y al cloro en la sal de mesa?", ["Iónico", "Covalente no polar", "Covalente polar", "Metálico"], "El sodio cede un electrón y el cloro lo recibe. Los iones de carga contraria se atraen.");
num(A, R`¿Cuántos electrones caben como máximo en el nivel $n = 3$?`, [18, 8, 9, 32], "", () => 2 * 3 ** 2, R`El máximo por nivel es $2n^2 = 2 \cdot 9 = 18$.`);
con(A, "¿Cuál de estos elementos es el más electronegativo?", ["Flúor", "Oxígeno", "Cloro", "Sodio"], "La electronegatividad crece hacia arriba y a la derecha de la tabla, sin contar los gases nobles.");
con(A, "¿En qué se diferencian dos isótopos de un mismo elemento?", ["En el número de neutrones", "En el número de protones", "En el número atómico", "En el símbolo químico"], "Si cambiara el número de protones, sería otro elemento.");

const E = "Estequiometría";
num(E, R`¿Cuántos moles hay en 90 g de agua, si la masa molar del $\text{H}_2\text{O}$ es 18 g/mol?`, [5, 2, 3, 4], "mol", () => 90 / (2 * 1 + 16), R`$n = \frac{90}{18} = 5$ mol.`);
num(E, R`¿Cuál es la masa molar del $\text{CaCO}_3$? Usa Ca = 40, C = 12 y O = 16.`, [100, 68, 116, 84], "g/mol", () => 40 + 12 + 3 * 16, R`$40 + 12 + 3 \cdot 16 = 100$ g/mol. Hay tres oxígenos.`);
num(E, R`En $\text{CH}_4 + 2\,\text{O}_2 \rightarrow \text{CO}_2 + 2\,\text{H}_2\text{O}$, ¿cuántos moles de oxígeno se necesitan para quemar 3 mol de metano?`, [6, 3, 1.5, 9], "mol", () => 3 * 2, "Por cada mol de metano se usan 2 de oxígeno.");
num(E, R`Al quemar 32 g de $\text{CH}_4$ con oxígeno suficiente, ¿cuántos gramos de $\text{CO}_2$ se forman? Usa C = 12, H = 1 y O = 16.`, [88, 44, 32, 64], "g", () => (32 / (12 + 4)) * (12 + 32), R`32 g son 2 mol de metano. Cada uno da 1 mol de $\text{CO}_2$: $2 \cdot 44 = 88$ g.`);
num(E, R`Al balancear $\text{C}_3\text{H}_8 + x\,\text{O}_2 \rightarrow 3\,\text{CO}_2 + 4\,\text{H}_2\text{O}$, ¿cuánto vale $x$?`, [5, 10, 7, 3], "", () => (3 * 2 + 4) / 2, R`A la derecha hay $6 + 4 = 10$ átomos de oxígeno, es decir 5 moléculas de $\text{O}_2$.`);
num(E, R`En $2\,\text{H}_2 + \text{O}_2 \rightarrow 2\,\text{H}_2\text{O}$ se juntan 4 mol de hidrógeno con 1 mol de oxígeno. ¿Cuántos moles de agua se forman?`, [2, 4, 5, 1], "mol", () => 2 * Math.min(4 / 2, 1 / 1), "El oxígeno se acaba primero. Con 1 mol de oxígeno solo se forman 2 mol de agua, y sobra hidrógeno.");
num(E, "¿Qué porcentaje de la masa del agua corresponde al oxígeno? Usa H = 1 y O = 16.", [88.9, 11.1, 33.3, 66.7], "%", () => Math.round((16 / 18) * 1000) / 10, R`$\frac{16}{18} \cdot 100 = 88{,}9$ %.`);

const S = "Soluciones";
num(S, "Se disuelven 2 mol de sal hasta completar 500 mL de solución. ¿Cuál es la molaridad?", [4, 1, 2, 2.5], "M", () => 2 / 0.5, R`$M = \frac{2}{0{,}5} = 4$ M. El volumen va en litros.`);
num(S, "¿Cuántos gramos de NaOH hacen falta para preparar 250 mL de solución 2 M? La masa molar es 40 g/mol.", [20, 80, 10, 40], "g", () => 0.25 * 2 * 40, R`$0{,}25 \cdot 2 = 0{,}5$ mol, y $0{,}5 \cdot 40 = 20$ g.`);
num(S, "Se toman 100 mL de una solución 6 M y se agrega agua hasta 300 mL. ¿Cuál es la nueva concentración?", [2, 18, 3, 1.5], "M", () => (6 * 100) / 300, R`$M_1V_1 = M_2V_2$, entonces $M_2 = \frac{6 \cdot 100}{300} = 2$ M.`);
num(S, "Se disuelven 20 g de sal en 180 g de agua. ¿Cuál es el porcentaje en masa de la sal?", [10, 11.1, 20, 9], "%", () => (20 / (20 + 180)) * 100, R`Se divide entre la masa total: $\frac{20}{200} \cdot 100 = 10$ %.`);
con(S, "¿Qué es una solución saturada?", ["La que ya no disuelve más soluto a esa temperatura", "La que tiene más agua que soluto", "La que contiene dos solutos", "La que está a punto de hervir"], "Si se agrega más soluto, queda en el fondo sin disolverse. Al cambiar la temperatura cambia ese límite.");
num(S, "¿Cuánta agua hay que agregar a 50 mL de una solución 4 M para que quede en 1 M?", [150, 200, 100, 50], "mL", () => (4 * 50) / 1 - 50, R`El volumen final debe ser $\frac{4 \cdot 50}{1} = 200$ mL. Ya hay 50, así que se agregan 150.`);

const G = "Gases";
num(G, "Un gas ocupa 4 L a 2 atm. Si la presión sube a 8 atm sin cambiar la temperatura, ¿qué volumen ocupa?", [1, 16, 2, 0.5], "L", () => (4 * 2) / 8, R`$P_1V_1 = P_2V_2$, entonces $V_2 = \frac{8}{8} = 1$ L.`);
num(G, "¿Qué volumen ocupan 3 mol de un gas ideal a 0 °C y 1 atm? Un mol ocupa 22,4 L.", [67.2, 22.4, 7.5, 44.8], "L", () => 3 * 22.4, R`$3 \cdot 22{,}4 = 67{,}2$ L.`);
num(G, "Un gas ocupa 6 L a 300 K. Se calienta a 450 K sin cambiar la presión. ¿Qué volumen ocupa?", [9, 4, 12, 7.5], "L", () => (6 * 450) / 300, R`$\frac{V_1}{T_1} = \frac{V_2}{T_2}$, entonces $V_2 = 6 \cdot \frac{450}{300} = 9$ L.`);
num(G, "Un recipiente cerrado y rígido tiene gas a 2 atm y 300 K. ¿Cuál será la presión a 600 K?", [4, 1, 2, 8], "atm", () => (2 * 600) / 300, "Con volumen fijo, la presión crece en la misma proporción que la temperatura en kelvin.");
num(G, R`¿Cuántos moles de gas hay en 24,6 L a 1 atm y 300 K? Usa $R = 0{,}082\ \text{atm·L/(mol·K)}$.`, [1, 2, 0.5, 3], "mol", () => (1 * 24.6) / (0.082 * 300), R`$n = \frac{PV}{RT} = \frac{24{,}6}{24{,}6} = 1$ mol.`);
num(G, "Una mezcla de 2 mol de nitrógeno y 3 mol de oxígeno está a 10 atm. ¿Cuál es la presión parcial del oxígeno?", [6, 4, 3, 5], "atm", () => (3 / (2 + 3)) * 10, R`El oxígeno es $\frac{3}{5}$ de los moles, y le toca esa parte de la presión: 6 atm.`);

const P = "Reacciones y pH";
num(P, "¿Cuál es el pH de una solución de HCl 0,001 M?", [3, 1, 11, 2], "", () => -Math.log10(0.001), R`El HCl se disocia por completo: $\text{pH} = -\log 10^{-3} = 3$.`);
num(P, "Una solución tiene pH 9 a 25 °C. ¿Cuál es su pOH?", [5, 9, 14, 7], "", () => 14 - 9, R`A 25 °C, $\text{pH} + \text{pOH} = 14$.`);
con(P, R`En $\text{Zn} + \text{CuSO}_4 \rightarrow \text{ZnSO}_4 + \text{Cu}$, ¿quién se oxida?`, ["El zinc", "El cobre", "El azufre", "El oxígeno"], "El zinc pasa de 0 a +2: pierde dos electrones. El cobre los gana y se reduce.");
num(P, R`¿Cuál es el número de oxidación del manganeso en $\text{KMnO}_4$?`, [7, 5, 4, 8], (n) => `+${n}`, () => 4 * 2 - 1, R`$(+1) + x + 4(-2) = 0$, entonces $x = +7$.`);
con(P, "¿Qué se forma cuando un ácido como el HCl reacciona con una base como el NaOH?", ["Sal y agua", "Sal e hidrógeno", "Óxido y agua", "Solo agua"], R`Es una neutralización: $\text{HCl} + \text{NaOH} \rightarrow \text{NaCl} + \text{H}_2\text{O}$.`);
con(P, "¿Qué hace un catalizador en una reacción?", ["Baja la energía de activación y no se consume", "Aumenta la cantidad de producto en el equilibrio", "Aporta la energía que falta", "Se convierte en producto"], "Ofrece un camino más fácil. La reacción llega antes al mismo equilibrio.");
num(P, "¿Cuántas veces más iones hidrógeno tiene una solución de pH 4 que una de pH 6?", [100, 2, 20, 10], "", () => 10 ** -4 / 10 ** -6, R`Cada unidad de pH es un factor de 10. Dos unidades son $10^2 = 100$.`);

export default m.lista;
