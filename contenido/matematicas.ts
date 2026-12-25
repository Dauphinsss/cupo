import { materia } from "./base";
import { triangulo } from "./figuras";
const R = String.raw;
const algebra = materia("Aritmética y Álgebra");
const geometria = materia("Geometría y Trigonometría");
let { con, num, frac } = algebra;

const N = "Aritmética";
num(N, "¿Cuál es el máximo común divisor de 84 y 126?", [42, 21, 14, 252], "", () => { let a = 84, b = 126; while (b) [a, b] = [b, a % b]; return a; }, R`$84 = 2^2 \cdot 3 \cdot 7$ y $126 = 2 \cdot 3^2 \cdot 7$. Lo común es $2 \cdot 3 \cdot 7 = 42$.`);
num(N, "Un bus sale cada 12 minutos y otro cada 18. Si salen juntos a las 8:00, ¿cuántos minutos pasan hasta que vuelven a salir juntos?", [36, 30, 216, 6], "min", () => { let k = 1; while (k % 12 || k % 18) k++; return k; }, R`Es el mínimo común múltiplo: $12 = 2^2 \cdot 3$ y $18 = 2 \cdot 3^2$, entonces $2^2 \cdot 3^2 = 36$.`);
num(N, "Si 6 obreros terminan una obra en 10 días, ¿en cuántos días la terminan 4 obreros al mismo ritmo?", [15, 6.7, 12, 20], "días", () => (6 * 10) / 4, "Con menos obreros se tarda más: es una proporción inversa. La obra pide 60 días de trabajo de un obrero, y 60 entre 4 son 15.");
num(N, "Se reparten 720 Bs entre dos hermanos en la razón 4 a 5. ¿Cuánto recibe el que menos recibe?", [320, 400, 360, 180], "Bs", () => (720 * 4) / (4 + 5), R`Son 9 partes de $\frac{720}{9} = 80$ Bs. Al menor le tocan 4: 320 Bs.`);
num(N, R`¿Cuánto vale $\dfrac{3}{4} - \dfrac{1}{2} \cdot \dfrac{1}{2}$?`, [0.5, 0.125, 0.25, 1], "", () => 3 / 4 - (1 / 2) * (1 / 2), R`Primero se multiplica: $\frac{1}{2} \cdot \frac{1}{2} = \frac{1}{4}$. Luego $\frac{3}{4} - \frac{1}{4} = \frac{1}{2}$.`);
num(N, "¿Cuántos divisores positivos tiene el número 60?", [12, 8, 10, 6], "", () => { let k = 0; for (let i = 1; i <= 60; i++) if (60 % i === 0) k++; return k; }, R`$60 = 2^2 \cdot 3 \cdot 5$, así que tiene $3 \cdot 2 \cdot 2 = 12$ divisores.`);

const A = "Álgebra";
num(A, R`Si $3x - 7 = 2x + 5$, ¿cuánto vale $x$?`, [12, -2, 2, 5], "", () => (5 + 7) / (3 - 2), R`Pasando términos: $3x - 2x = 5 + 7$, entonces $x = 12$.`);
num(A, "La suma de dos números es 27 y su diferencia es 5. ¿Cuál es el mayor?", [16, 11, 22, 14], "", () => (27 + 5) / 2, R`Sumando las dos ecuaciones: $2a = 27 + 5 = 32$, así que $a = 16$.`);
num(A, R`¿Cuál es el producto de las raíces de $2x^2 - 9x + 4 = 0$?`, [2, 4.5, -2, 9], "", () => { const d = Math.sqrt(81 - 32); return ((9 + d) / 4) * ((9 - d) / 4); }, R`El producto de las raíces es $\frac{c}{a} = \frac{4}{2} = 2$. Las raíces son $4$ y $\frac{1}{2}$.`);
con(A, R`¿Cuál es la factorización de $x^2 - 5x - 14$?`, [R`$(x - 7)(x + 2)$`, R`$(x + 7)(x - 2)$`, R`$(x - 14)(x + 1)$`, R`$(x - 7)(x - 2)$`], R`Se buscan dos números que multiplicados den $-14$ y sumados den $-5$: son $-7$ y $2$.`);
con(A, R`Para $x \neq 3$, ¿a qué es igual $\dfrac{x^2 - 9}{x - 3}$?`, [R`$x + 3$`, R`$x - 3$`, R`$x^2 - 3$`, R`$x + 9$`], R`$x^2 - 9 = (x - 3)(x + 3)$. Al simplificar $x - 3$ queda $x + 3$.`);
num(A, "Un artículo de 240 Bs sube 25 % y después baja 20 %. ¿Cuál es el precio final?", [240, 252, 228, 250], "Bs", () => 240 * 1.25 * 0.8, R`$240 \cdot 1{,}25 = 300$ y $300 \cdot 0{,}80 = 240$. La rebaja se aplica sobre el precio ya aumentado.`);
num(A, "En una progresión aritmética el primer término es 4 y la diferencia es 3. ¿Cuál es el término 20?", [61, 64, 60, 57], "", () => { let a = 4; for (let i = 1; i < 20; i++) a += 3; return a; }, R`$a_{20} = 4 + 19 \cdot 3 = 61$. Se suma la diferencia 19 veces, no 20.`);

const F = "Funciones y logaritmos";
num(F, R`Si $f(x) = 2x^2 - 3x + 1$, ¿cuánto vale $f(-2)$?`, [15, 3, -13, 9], "", () => 2 * (-2) ** 2 - 3 * -2 + 1, R`$f(-2) = 2 \cdot 4 + 6 + 1 = 15$. El cuadrado de $-2$ es positivo.`);
num(F, R`Si $\log_2 x + \log_2 (x - 2) = 3$, ¿cuánto vale $x$?`, [4, 2, 3, 6], "", () => 1 + Math.sqrt(1 + 2 ** 3), R`De $x(x - 2) = 8$ salen $4$ y $-2$. El $-2$ se descarta, porque no hay logaritmo de un número negativo.`);
num(F, R`Si $3^{2x - 1} = 27$, ¿cuánto vale $x$?`, [2, 1.5, 3, 1], "", () => (Math.log(27) / Math.log(3) + 1) / 2, R`Como $27 = 3^3$, los exponentes son iguales: $2x - 1 = 3$ y $x = 2$.`);
num(F, R`¿Cuánto vale $\log 1000 + \ln e^2 - \log_2 8$?`, [2, 5, 8, 3], "", () => Math.log10(1000) + Math.log(Math.E ** 2) - Math.log2(8), R`$3 + 2 - 3 = 2$.`);
num(F, "Un cultivo empieza con 500 bacterias y se duplica cada 3 horas. ¿Cuántas habrá a las 12 horas?", [8000, 2000, 4000, 6000], "", () => 500 * 2 ** (12 / 3), R`En 12 horas se duplica 4 veces: $500 \cdot 2^4 = 8000$.`);
num(F, R`¿Cuál es el valor mínimo de $y = x^2 - 6x + 5$?`, [-4, 5, 3, -9], "", () => Math.min(...Array.from({ length: 201 }, (_, i) => (i / 20) ** 2 - 6 * (i / 20) + 5)), R`El vértice está en $x = 3$, y ahí $y = 9 - 18 + 5 = -4$.`);
con(F, R`¿Para qué valores de $x$ existe $\sqrt{4 - x^2}$ en los números reales?`, [R`$-2 \le x \le 2$`, R`$x \ge 2$`, R`$x \le 4$`, R`$x \ge 0$`], R`Hace falta que $4 - x^2 \ge 0$, es decir $x^2 \le 4$.`);

({ con, num, frac } = geometria);
const G = "Geometría";
num(G, "Los catetos de un triángulo rectángulo miden 9 cm y 12 cm. ¿Cuánto mide la hipotenusa?", [15, 21, 10.5, 13], "cm", () => Math.hypot(9, 12), R`$\sqrt{9^2 + 12^2} = \sqrt{225} = 15$.`, triangulo);
num(G, R`El perímetro de un círculo es $10\pi$ cm. ¿Cuál es su área?`, [25, 100, 10, 50], (n) => R`$${n}\pi$ cm²`, () => (10 / 2) ** 2, R`De $2\pi r = 10\pi$ sale $r = 5$. El área es $\pi r^2 = 25\pi$.`);
num(G, "¿Cuánto suman los ángulos interiores de un hexágono?", [720, 540, 360, 900], (n) => `${n}°`, () => (6 - 2) * 180, R`Un hexágono se divide en 4 triángulos: $4 \cdot 180° = 720°$.`);
num(G, "Si la arista de un cubo se duplica, ¿por cuánto se multiplica su volumen?", [8, 2, 4, 6], "", () => 2 ** 3 / 1 ** 3, R`$(2a)^3 = 8a^3$.`);
num(G, "¿Cuál es el volumen de un cilindro de radio 3 cm y altura 7 cm?", [63, 21, 42, 126], (n) => R`$${n}\pi$ cm³`, () => 3 ** 2 * 7, R`$V = \pi r^2 h = \pi \cdot 9 \cdot 7 = 63\pi$.`);
num(G, R`¿Cuál es la distancia entre los puntos $(1, 2)$ y $(7, 10)$?`, [10, 14, 8, 6], "", () => Math.hypot(7 - 1, 10 - 2), R`$\sqrt{6^2 + 8^2} = \sqrt{100} = 10$.`);
num(G, "Una vara de 1,5 m da una sombra de 2 m. A la misma hora, un árbol da una sombra de 6 m. ¿Cuánto mide el árbol?", [4.5, 8, 3, 5.5], "m", () => (1.5 / 2) * 6, R`Los triángulos son semejantes: $\frac{h}{6} = \frac{1{,}5}{2}$, entonces $h = 4{,}5$ m.`);

const T = "Trigonometría";
num(T, R`Si $\operatorname{sen}\theta = 0{,}6$ y $\theta$ es agudo, ¿cuánto vale $\cos\theta$?`, [0.8, 0.4, 0.75, 1.25], "", () => Math.sqrt(1 - 0.6 ** 2), R`$\cos\theta = \sqrt{1 - 0{,}36} = \sqrt{0{,}64} = 0{,}8$.`);
num(T, R`¿Cuánto vale $\operatorname{sen} 30° + \cos 60°$?`, [1, 0.5, 0, 1.5], "", () => Math.sin(Math.PI / 6) + Math.cos(Math.PI / 3), R`Los dos valen $\frac{1}{2}$, así que suman 1.`);
num(T, R`Una escalera de 10 m se apoya en una pared y forma 60° con el piso. ¿A qué altura llega? Usa $\sqrt{3} = 1{,}73$.`, [8.65, 5, 17.3, 7.07], "m", () => (10 * 1.73) / 2, R`$h = 10 \operatorname{sen} 60° = 10 \cdot \frac{1{,}73}{2} = 8{,}65$ m.`);
con(T, R`¿A qué es igual $\dfrac{1 - \cos^2 x}{\operatorname{sen} x}$?`, [R`$\operatorname{sen} x$`, R`$\cos x$`, R`$\tan x$`, "$1$"], R`$1 - \cos^2 x = \operatorname{sen}^2 x$. Al dividir entre $\operatorname{sen} x$ queda $\operatorname{sen} x$.`);
frac(T, "¿Cuántos radianes son 150°?", [[R`$\frac{5\pi}{6}$`, 5 / 6], [R`$\frac{3\pi}{4}$`, 3 / 4], [R`$\frac{2\pi}{3}$`, 2 / 3], [R`$\frac{7\pi}{6}$`, 7 / 6]], () => 150 / 180, R`$150 \cdot \frac{\pi}{180} = \frac{5\pi}{6}$.`);
frac(T, R`¿Cuál es el período de $y = 3\operatorname{sen}(4x)$?`, [[R`$\frac{\pi}{2}$`, 0.5], [R`$2\pi$`, 2], [R`$4\pi$`, 4], [R`$\frac{3\pi}{4}$`, 0.75]], () => 2 / 4, R`El período es $\frac{2\pi}{4} = \frac{\pi}{2}$. El 3 cambia la altura de la onda, no su período.`);
num(T, "Dos lados de un triángulo miden 5 cm y 8 cm, y forman un ángulo de 60°. ¿Cuánto mide el tercer lado?", [7, 9, 6, 13], "cm", () => Math.sqrt(25 + 64 - 2 * 5 * 8 * Math.cos(Math.PI / 3)), R`Ley de cosenos: $c^2 = 25 + 64 - 2 \cdot 5 \cdot 8 \cdot \frac{1}{2} = 49$, entonces $c = 7$.`);

const L = "Recta y circunferencia";
num(L, R`¿Cuál es la pendiente de la recta que pasa por $(1, 2)$ y $(4, 11)$?`, [3, 9, 0.33, -3], "", () => (11 - 2) / (4 - 1), R`$m = \frac{11 - 2}{4 - 1} = 3$.`);
con(L, R`¿Cuál es la ecuación de la recta de pendiente 2 que pasa por $(0, -3)$?`, [R`$y = 2x - 3$`, R`$y = -3x + 2$`, R`$y = 2x + 3$`, R`$y = -2x - 3$`], R`En $y = mx + b$, la pendiente es $m = 2$ y el corte con el eje $y$ es $b = -3$.`);
con(L, R`¿Cuál de estas rectas es perpendicular a $y = 2x + 1$?`, [R`$y = -\frac{1}{2}x + 4$`, R`$y = 2x - 5$`, R`$y = -2x + 1$`, R`$y = \frac{1}{2}x$`], R`Dos rectas son perpendiculares si sus pendientes multiplicadas dan $-1$: $2 \cdot \left(-\frac{1}{2}\right) = -1$.`);
num(L, R`¿Cuál es la distancia del punto $(3, 4)$ a la recta $3x + 4y - 5 = 0$?`, [4, 20, 5, 25], "", () => Math.abs(3 * 3 + 4 * 4 - 5) / Math.hypot(3, 4), R`$\frac{|9 + 16 - 5|}{\sqrt{3^2 + 4^2}} = \frac{20}{5} = 4$.`);
num(L, "Un ángulo inscrito en una circunferencia abarca un arco de 110°. ¿Cuánto mide el ángulo?", [55, 110, 220, 70], (n) => `${n}°`, () => 110 / 2, "El ángulo inscrito mide la mitad del arco que abarca.");
num(L, "Desde un punto a 13 cm del centro de una circunferencia de radio 5 cm se traza una tangente. ¿Cuánto mide hasta el punto de contacto?", [12, 8, 18, 14], "cm", () => Math.sqrt(13 ** 2 - 5 ** 2), R`El radio y la tangente forman un ángulo recto: $\sqrt{169 - 25} = 12$ cm.`);

({ con, num, frac } = algebra);
const P = "Probabilidad y conteo";
frac(P, "Se lanzan dos dados. ¿Cuál es la probabilidad de que sumen 7?", [[R`$\frac{1}{6}$`, 1 / 6], [R`$\frac{1}{12}$`, 1 / 12], [R`$\frac{7}{36}$`, 7 / 36], [R`$\frac{1}{36}$`, 1 / 36]], () => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === 7) k++; return k / 36; }, R`Hay 6 parejas que suman 7 entre 36 posibles: $\frac{6}{36} = \frac{1}{6}$.`);
num(P, "¿Cuántos grupos distintos de 3 personas se pueden formar con 8 personas?", [56, 336, 24, 512], "", () => { let k = 0; for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (let c = b + 1; c < 8; c++) k++; return k; }, R`El orden no importa: $\binom{8}{3} = \frac{8 \cdot 7 \cdot 6}{3 \cdot 2 \cdot 1} = 56$.`);
num(P, "El promedio de cinco notas es 62. Cuatro de ellas son 55, 70, 64 y 58. ¿Cuál es la quinta?", [63, 62, 61, 65], "", () => 62 * 5 - (55 + 70 + 64 + 58), R`Las cinco suman $62 \cdot 5 = 310$ y las cuatro suman 247. Falta 63.`);
num(P, "¿Cuántos números de tres cifras distintas se forman con 1, 2, 3, 4 y 5?", [60, 125, 15, 10], "", () => { let k = 0; for (let n = 111; n <= 555; n++) { const s = String(n); if (/^[1-5]{3}$/.test(s) && new Set(s).size === 3) k++; } return k; }, R`$5 \cdot 4 \cdot 3 = 60$, porque las cifras no se repiten.`);
frac(P, "Una bolsa tiene 4 bolitas rojas y 6 azules. Se sacan dos sin devolver la primera. ¿Cuál es la probabilidad de que ambas sean rojas?", [[R`$\frac{2}{15}$`, 2 / 15], [R`$\frac{4}{25}$`, 4 / 25], [R`$\frac{2}{5}$`, 2 / 5], [R`$\frac{1}{6}$`, 1 / 6]], () => { let k = 0, n = 0; for (let a = 0; a < 10; a++) for (let b = 0; b < 10; b++) if (a !== b) { n++; if (a < 4 && b < 4) k++; } return k / n; }, R`$\frac{4}{10} \cdot \frac{3}{9} = \frac{12}{90} = \frac{2}{15}$.`);
num(P, "¿Cuál es la mediana de 4, 9, 2, 7, 11 y 5?", [6, 7, 5, 6.5], "", () => { const s = [4, 9, 2, 7, 11, 5].sort((a, b) => a - b); return (s[2]! + s[3]!) / 2; }, "Ordenados son 2, 4, 5, 7, 9 y 11. La mediana es el promedio de los dos del centro, 5 y 7.");

export default [...algebra.lista, ...geometria.lista];
