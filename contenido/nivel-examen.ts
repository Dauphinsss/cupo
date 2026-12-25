import { materia } from "./base";
/**
 * Problemas propios con la forma del examen de Tecnología: varios pasos, cinco opciones y «Ninguno» al final.
 * De los exámenes publicados se tomó la estructura y el nivel, no los enunciados.
 */
const R = String.raw;
const N = "Ninguno";
const A = materia("Aritmética y Álgebra");
const G = materia("Geometría y Trigonometría");
const F = materia("Física");
const Q = materia("Química");
const B = materia("Biología");

type M = typeof A;
/** Como `num`, con «Ninguno» de quinta opción. */
const num = (m: M, tema: string, enunciado: string, valores: number[], unidad: string, calculo: () => number, explicacion: string) => {
  m.num(tema, enunciado, valores, unidad, calculo, explicacion);
  m.lista.at(-1)!.opciones.push(N);
};

const P = "Progresiones y sistemas";
num(A, P, "La suma de los 15 primeros términos de una progresión aritmética es 345 y el primero es 2. ¿Cuál es la diferencia?", [3, 2, 4, 6], "", () => { for (let d = -50; d <= 50; d++) { let s = 0; for (let i = 0; i < 15; i++) s += 2 + i * d; if (s === 345) return d; } return Number.NaN; }, R`$S = \frac{15}{2}(2 \cdot 2 + 14d) = 345$, entonces $4 + 14d = 46$ y $d = 3$.`);
num(A, P, "Tres números positivos están en progresión geométrica creciente. Suman 26 y su producto es 216. ¿Cuál es el mayor?", [18, 12, 6, 24], "", () => { const m = Math.cbrt(216), s = 26 - m; return (s + Math.sqrt(s * s - 4 * m * m)) / 2; }, R`El del medio es $\sqrt[3]{216} = 6$. Los otros dos suman 20 y multiplicados dan 36: son 2 y 18.`);
num(A, P, R`Si $x + y = 7$ y $x^2 + y^2 = 29$, ¿cuánto vale $xy$?`, [10, 20, 14, 12], "", () => (7 ** 2 - 29) / 2, R`$(x + y)^2 = x^2 + y^2 + 2xy$, entonces $49 = 29 + 2xy$ y $xy = 10$.`);
num(A, P, R`Si $\log_3 x + \log_9 x = 6$, ¿cuánto vale $x$?`, [81, 27, 243, 9], "", () => 3 ** (6 / (1 + 1 / 2)), R`$\log_9 x = \frac{1}{2}\log_3 x$. Entonces $\frac{3}{2}\log_3 x = 6$, $\log_3 x = 4$ y $x = 81$.`);
num(A, P, R`¿Cuál es el coeficiente de $x^3$ en el desarrollo de $(2x - 1)^5$?`, [80, -80, 40, 10], "", () => { let p = [1]; for (let k = 0; k < 5; k++) { const q = new Array(p.length + 1).fill(0); p.forEach((c, i) => { q[i] -= c; q[i + 1] += 2 * c; }); p = q; } return p[3]!; }, R`$\binom{5}{3}(2x)^3(-1)^2 = 10 \cdot 8x^3 = 80x^3$.`);
num(A, P, "Una llave llena un tanque en 6 horas y otra en 4 horas. Un desagüe lo vacía en 12 horas. Con los tres abiertos, ¿en cuánto tiempo se llena?", [3, 2.4, 5, 10], "h", () => 1 / (1 / 6 + 1 / 4 - 1 / 12), R`En una hora se llena $\frac{1}{6} + \frac{1}{4} - \frac{1}{12} = \frac{1}{3}$ del tanque.`);
A.con(P, R`¿Cuál es el resto de dividir $x^3 - 2x^2 + 5x - 1$ entre $x - 2$?`, [N, "5", "$-1$", "7", "11"], R`Por el teorema del resto se reemplaza $x = 2$: $8 - 8 + 10 - 1 = 9$. No está entre las opciones.`);

const C = "Cónicas, identidades y figuras";
num(G, C, R`¿Cuál es el radio de la circunferencia $x^2 + y^2 - 6x + 4y - 12 = 0$?`, [5, 25, 12, 3], "", () => Math.sqrt(3 ** 2 + 2 ** 2 + 12), R`Completando cuadrados: $(x - 3)^2 + (y + 2)^2 = 25$.`);
num(G, C, R`¿Qué distancia hay entre los focos de la elipse $\dfrac{x^2}{25} + \dfrac{y^2}{9} = 1$?`, [8, 4, 10, 6], "", () => 2 * Math.sqrt(25 - 9), R`$c = \sqrt{a^2 - b^2} = \sqrt{16} = 4$, y entre los dos focos hay $2c = 8$.`);
num(G, C, R`Si $\tan x + \cot x = 4$, ¿cuánto vale $\operatorname{sen} 2x$?`, [0.5, 0.25, 2, 4], "", () => { const t = 2 + Math.sqrt(3); return Math.sin(2 * Math.atan(t)); }, R`$\tan x + \cot x = \frac{1}{\operatorname{sen} x \cos x} = \frac{2}{\operatorname{sen} 2x}$, entonces $\operatorname{sen} 2x = \frac{1}{2}$.`);
num(G, C, R`¿Cuántas soluciones tiene $2\cos^2 x - \cos x - 1 = 0$ en el intervalo $[0, 2\pi)$?`, [3, 2, 4, 1], "", () => [1, -0.5].reduce((n, c) => { const x = Math.acos(c); return n + (Math.abs(2 * c * c - c - 1) < 1e-12 ? (x === 0 || Math.abs(x - Math.PI) < 1e-12 ? 1 : 2) : 0); }, 0), R`Se factoriza: $(2\cos x + 1)(\cos x - 1) = 0$. $\cos x = 1$ da una solución y $\cos x = -\frac{1}{2}$ da dos.`);
num(G, C, "Los lados de un triángulo miden 13, 14 y 15 cm. ¿Cuál es su área?", [84, 91, 42, 105], "cm²", () => { const s = 21; return Math.sqrt(s * (s - 13) * (s - 14) * (s - 15)); }, R`Fórmula de Herón con $s = 21$: $\sqrt{21 \cdot 8 \cdot 7 \cdot 6} = 84$.`);
num(G, C, "Las bases de un trapecio isósceles miden 10 y 22 cm, y los lados iguales 10 cm. ¿Cuál es su área?", [128, 160, 256, 96], "cm²", () => ((10 + 22) / 2) * Math.sqrt(10 ** 2 - ((22 - 10) / 2) ** 2), R`La altura es $\sqrt{10^2 - 6^2} = 8$, y el área $\frac{10 + 22}{2} \cdot 8 = 128$.`);

const D = "Problemas combinados";
num(F, D, R`Un bloque baja por un plano inclinado con coeficiente de roce 0,25. Si $\operatorname{sen}\theta = 0{,}6$ y $\cos\theta = 0{,}8$, ¿cuál es su aceleración? Usa $g = 10\ \text{m/s}^2$.`, [4, 6, 8, 2], "m/s²", () => 10 * (0.6 - 0.25 * 0.8), R`$a = g(\operatorname{sen}\theta - \mu\cos\theta) = 10(0{,}6 - 0{,}2) = 4$. La masa se cancela.`);
num(F, D, R`Dos bloques de 3 kg y 5 kg cuelgan de una cuerda que pasa por una polea fija sin roce. ¿Cuánto vale la tensión? Usa $g = 10\ \text{m/s}^2$.`, [37.5, 40, 30, 80], "N", () => { const a = ((5 - 3) * 10) / 8; return 3 * (10 + a); }, R`Aceleran a $\frac{(5 - 3) \cdot 10}{8} = 2{,}5\ \text{m/s}^2$. En el de 3 kg: $T = 3(10 + 2{,}5) = 37{,}5$ N.`);
num(F, D, R`Un auto toma una curva plana de 50 m de radio con coeficiente de roce 0,5. ¿Cuál es, más o menos, la mayor rapidez sin derrapar? Usa $g = 10\ \text{m/s}^2$.`, [15.8, 25, 5, 22.4], "m/s", () => Math.round(Math.sqrt(0.5 * 10 * 50) * 10) / 10, R`El roce da la fuerza hacia el centro: $\mu mg = \frac{mv^2}{r}$, entonces $v = \sqrt{0{,}5 \cdot 10 \cdot 50} \approx 15{,}8$ m/s.`);
num(F, D, R`Se lanza un proyectil a 40 m/s con un ángulo de 30° sobre el piso. ¿Cuánto tiempo está en el aire? Usa $g = 10\ \text{m/s}^2$.`, [4, 2, 8, 6.9], "s", () => (2 * 40 * Math.sin(Math.PI / 6)) / 10, R`La velocidad vertical es $40 \operatorname{sen} 30° = 20$ m/s. Sube 2 s y baja 2 s.`);
num(F, D, "Una bala de 20 g que va a 300 m/s se incrusta en un bloque de 1,98 kg en reposo. ¿Con qué rapidez se mueven juntos?", [3, 6, 1.5, 30], "m/s", () => (0.02 * 300) / (0.02 + 1.98), R`Se conserva el momento: $0{,}02 \cdot 300 = 2v$, entonces $v = 3$ m/s. La energía cinética no se conserva.`);
num(F, D, "Un carrito se suelta sin roce y debe completar un rizo vertical de 2 m de radio. ¿Desde qué altura mínima debe partir?", [5, 4, 2, 6], "m", () => 2 * 2 + 2 / 2, R`Arriba necesita $v^2 = gr$. La energía da $gh = g(2r) + \frac{gr}{2}$, entonces $h = \frac{5}{2}r = 5$ m.`);

const K = "Cálculos combinados";
num(Q, K, "Una solución de HCl tiene 36,5 % en masa y densidad 1,2 g/mL. ¿Cuál es su molaridad? La masa molar es 36,5 g/mol.", [12, 10, 1.2, 36.5], "M", () => (1000 * 1.2 * 0.365) / 36.5, R`Un litro pesa 1200 g y tiene $1200 \cdot 0{,}365 = 438$ g de HCl, que son 12 mol.`);
num(Q, K, R`¿Cuál es la densidad del $\text{CO}_2$ a 1 atm y 27 °C? Usa $R = 0{,}082\ \text{atm·L/(mol·K)}$, C = 12 y O = 16.`, [1.79, 19.9, 0.56, 2.44], "g/L", () => Math.round((44 / (0.082 * 300)) * 100) / 100, R`$\rho = \frac{PM}{RT} = \frac{44}{0{,}082 \cdot 300} \approx 1{,}79$ g/L. La temperatura va en kelvin.`);
num(Q, K, R`En $\text{N}_2 + 3\,\text{H}_2 \rightarrow 2\,\text{NH}_3$, de 56 g de nitrógeno se obtienen 51 g de amoníaco. ¿Cuál es el rendimiento? Usa N = 14 y H = 1.`, [75, 91, 50, 80], "%", () => (51 / ((56 / 28) * 2 * 17)) * 100, R`56 g son 2 mol de nitrógeno, que darían 4 mol de amoníaco: 68 g. El rendimiento es $\frac{51}{68} = 75$ %.`);
Q.con(K, "Un compuesto tiene 40 % de carbono, 6,7 % de hidrógeno y 53,3 % de oxígeno. Su masa molar es 180 g/mol. ¿Cuál es su fórmula molecular?", [R`$\text{C}_6\text{H}_{12}\text{O}_6$`, R`$\text{CH}_2\text{O}$`, R`$\text{C}_3\text{H}_6\text{O}_3$`, R`$\text{C}_{12}\text{H}_{22}\text{O}_{11}$`, N], R`La fórmula empírica es $\text{CH}_2\text{O}$, de 30 g/mol. Como $\frac{180}{30} = 6$, se multiplica por 6.`);
num(Q, K, R`¿Qué volumen de NaOH 0,5 M neutraliza 25 mL de $\text{H}_2\text{SO}_4$ 1 M?`, [100, 50, 25, 12.5], "mL", () => (2 * 25 * 1) / 0.5, R`Cada mol de ácido necesita 2 de base: $25 \cdot 2 = 50$ mmol, y $\frac{50}{0{,}5} = 100$ mL.`);
num(Q, K, R`Al balancear $\text{KMnO}_4 + \text{HCl} \rightarrow \text{KCl} + \text{MnCl}_2 + \text{Cl}_2 + \text{H}_2\text{O}$ con los menores enteros, ¿qué coeficiente lleva el HCl?`, [16, 8, 10, 2], "", () => { for (let k = 1; k < 9; k++) for (let c = 1; c < 30; c++) { const h = k + 2 * k + 2 * c; if (h === 8 * k && Number.isInteger(c)) return h; } return Number.NaN; }, R`El manganeso gana 5 electrones y cada cloro pierde 1. Queda $2\,\text{KMnO}_4 + 16\,\text{HCl} \rightarrow 2\,\text{KCl} + 2\,\text{MnCl}_2 + 5\,\text{Cl}_2 + 8\,\text{H}_2\text{O}$.`);

const L = "Moléculas y metabolismo";
B.con(L, "¿Qué es el catabolismo?", ["La degradación de moléculas grandes, que libera energía", "La formación de moléculas grandes, que gasta energía", "El transporte de agua por la membrana", "La copia del ADN", N], "El anabolismo es lo contrario: arma moléculas y gasta energía. Los dos juntos forman el metabolismo.");
B.con(L, "¿Qué polisacárido guardan los animales como reserva de energía?", ["Glucógeno", "Almidón", "Celulosa", "Quitina", N], "Se guarda sobre todo en el hígado y los músculos. El almidón es la reserva de las plantas.");
B.con(L, "¿Qué hace una enzima en una reacción?", ["Baja la energía necesaria para que empiece", "Aumenta la temperatura", "Se gasta como combustible", "Cambia el producto final", N], "Las enzimas aceleran las reacciones sin gastarse. Casi todas son proteínas.");
B.con(L, "¿En qué parte de la fotosíntesis se libera oxígeno?", ["En la fase luminosa, al romperse el agua", "En el ciclo de Calvin", "En la glucólisis", "En la respiración celular", N], "La luz rompe moléculas de agua. El ciclo de Calvin usa el dióxido de carbono para formar azúcares.");
B.con(L, "¿Cuáles son las unidades que forman las proteínas?", ["Aminoácidos", "Nucleótidos", "Ácidos grasos", "Monosacáridos", N], "Se unen por enlaces peptídicos. Los nucleótidos forman el ADN y el ARN.");

export default [A, G, F, Q, B].flatMap((m) => m.lista);
