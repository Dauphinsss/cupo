import { materia } from "./base";
import { palancaHidraulica, paralelo, velocidadTiempo } from "./figuras";
const R = String.raw;
const m = materia("Física");
const { con, num, frac } = m;
const g = 10;

const V = "Vectores";
num(V, "Dos fuerzas perpendiculares de 6 N y 8 N actúan sobre un cuerpo. ¿Cuánto vale su resultante?", [10, 14, 2, 48], "N", () => Math.hypot(6, 8), R`$\sqrt{6^2 + 8^2} = 10$ N. Solo se suman directo si apuntan hacia el mismo lado.`);
num(V, "Un vector de 20 unidades forma 60° con el eje horizontal. ¿Cuánto vale su componente horizontal?", [10, 17.3, 20, 5], "", () => 20 * Math.cos(Math.PI / 3), R`$20 \cos 60° = 20 \cdot 0{,}5 = 10$.`);
num(V, R`¿Cuál es el producto escalar de $\vec{a} = (2, 3)$ y $\vec{b} = (4, -1)$?`, [5, 11, 8, 24], "", () => 2 * 4 + 3 * -1, R`$2 \cdot 4 + 3 \cdot (-1) = 5$. El resultado es un número, no un vector.`);
con(V, "Si el producto escalar de dos vectores no nulos es cero, ¿cómo son?", ["Perpendiculares", "Paralelos", "Iguales", "Opuestos"], R`$\vec{a} \cdot \vec{b} = ab\cos\theta$, y el coseno es cero cuando el ángulo es de 90°.`);
con(V, "¿Cuál de estas magnitudes es un vector?", ["Velocidad", "Masa", "Temperatura", "Tiempo"], "Para describir una velocidad hace falta decir también hacia dónde. Las otras quedan completas con un número y su unidad.");

const C = "Cinemática";
num(C, R`Se lanza una pelota en horizontal a 12 m/s desde 20 m de altura. ¿A qué distancia de la base cae? Usa $g = 10\ \text{m/s}^2$.`, [24, 12, 40, 240], "m", () => 12 * Math.sqrt((2 * 20) / g), R`Tarda en caer $\sqrt{\frac{40}{10}} = 2$ s. En ese tiempo avanza $12 \cdot 2 = 24$ m.`);
num(C, "Una rueda da 30 vueltas por minuto. ¿Cuál es su período?", [2, 0.5, 30, 60], "s", () => 60 / 30, "Da 30 vueltas en 60 segundos, así que cada una toma 2 segundos.");
num(C, R`Un auto parte del reposo y acelera a $3\ \text{m/s}^2$. ¿Qué distancia recorre en 4 segundos?`, [24, 12, 36, 48], "m", () => 0.5 * 3 * 4 ** 2, R`$d = \frac{1}{2}at^2 = \frac{1}{2} \cdot 3 \cdot 16 = 24$ m.`);
num(C, "Un ciclista va a 18 km/h. ¿Cuál es su rapidez en metros por segundo?", [5, 64.8, 1.8, 10], "m/s", () => (18 * 1000) / 3600, R`$18 \cdot \frac{1000}{3600} = 5$ m/s. De km/h a m/s se divide entre 3,6.`);
num(C, R`Se suelta una piedra desde 45 m de altura. ¿Cuánto tarda en llegar al suelo? Usa $g = 10\ \text{m/s}^2$.`, [3, 4.5, 9, 2], "s", () => Math.sqrt((2 * 45) / g), R`De $h = \frac{1}{2}gt^2$ sale $t = \sqrt{\frac{90}{10}} = 3$ s.`);
num(C, "Un bus que va a 72 km/h se detiene en 5 segundos. ¿Cuál es el valor de su desaceleración?", [4, 14.4, 20, 2.5], "m/s²", () => 72 / 3.6 / 5, R`Primero se convierte: 72 km/h son 20 m/s. Luego $a = \frac{20}{5} = 4\ \text{m/s}^2$.`);
num(C, "Dos trenes separados por 180 km salen a la vez uno hacia el otro, a 50 km/h y 70 km/h. ¿En cuánto tiempo se encuentran?", [1.5, 2, 3, 9], "h", () => 180 / (50 + 70), R`Se acercan a $50 + 70 = 120$ km/h, y $\frac{180}{120} = 1{,}5$ h.`);
num(C, "El gráfico muestra la velocidad de un móvil. ¿Qué distancia recorre en los 10 segundos?", [64, 80, 48, 32], "m", () => { let d = 0; const dt = 0.001; for (let t = dt / 2; t < 10; t += dt) d += (t < 4 ? 2 * t : 8) * dt; return Math.round(d * 100) / 100; }, R`La distancia es el área bajo la línea: un triángulo de $\frac{4 \cdot 8}{2} = 16$ y un rectángulo de $6 \cdot 8 = 48$.`, velocidadTiempo);
num(C, R`Se lanza una pelota hacia arriba a 20 m/s. ¿Qué altura máxima alcanza? Usa $g = 10\ \text{m/s}^2$.`, [20, 40, 10, 200], "m", () => 20 ** 2 / (2 * g), R`$h = \frac{v^2}{2g} = \frac{400}{20} = 20$ m.`);

const D = "Dinámica";
num(D, "Sobre un cuerpo de 3 kg actúa una fuerza neta de 12 N. ¿Cuál es su aceleración?", [4, 36, 9, 0.25], "m/s²", () => 12 / 3, R`$a = \frac{F}{m} = \frac{12}{3} = 4\ \text{m/s}^2$.`);
num(D, R`¿Cuánto pesa un cuerpo de 5 kg de masa? Usa $g = 10\ \text{m/s}^2$.`, [50, 5, 0.5, 500], "N", () => 5 * g, R`El peso es una fuerza: $P = mg = 5 \cdot 10 = 50$ N.`);
num(D, R`Una caja de 10 kg se empuja con 60 N horizontales sobre un piso con coeficiente de roce 0,2. ¿Cuál es su aceleración? Usa $g = 10\ \text{m/s}^2$.`, [4, 6, 2, 8], "m/s²", () => (60 - 0.2 * 10 * g) / 10, R`El roce es $0{,}2 \cdot 100 = 20$ N. La fuerza neta es 40 N, entonces $a = \frac{40}{10} = 4\ \text{m/s}^2$.`);
num(D, "Un bloque de 2 kg empuja a otro de 3 kg sobre un piso sin roce. La fuerza sobre el primero es 20 N. ¿Qué fuerza recibe el segundo?", [12, 20, 8, 10], "N", () => 3 * (20 / (2 + 3)), R`Juntos aceleran a $\frac{20}{5} = 4\ \text{m/s}^2$. Para mover solo el de 3 kg hacen falta $3 \cdot 4 = 12$ N.`);
con(D, "Si la fuerza neta sobre un cuerpo es cero, ¿qué se puede asegurar?", ["Está en reposo o se mueve con velocidad constante", "Está en reposo", "Se detiene poco a poco", "No actúa ninguna fuerza sobre él"], "Sin fuerza neta no hay aceleración. Puede estar quieto o moverse en línea recta siempre a la misma rapidez, y puede haber fuerzas que se anulan entre sí.");
num(D, R`Una persona de 60 kg está en un ascensor que acelera hacia arriba a $2\ \text{m/s}^2$. ¿Qué fuerza le hace el piso? Usa $g = 10\ \text{m/s}^2$.`, [720, 600, 480, 120], "N", () => 60 * (g + 2), R`$N - mg = ma$, entonces $N = 60 \cdot (10 + 2) = 720$ N.`);

const E = "Trabajo y energía";
num(E, "¿Cuál es la energía cinética de un cuerpo de 2 kg que se mueve a 6 m/s?", [36, 72, 12, 6], "J", () => 0.5 * 2 * 6 ** 2, R`$E_c = \frac{1}{2}mv^2 = \frac{1}{2} \cdot 2 \cdot 36 = 36$ J.`);
num(E, "Se jala una caja con 50 N en una dirección que forma 60° con el piso, a lo largo de 8 m. ¿Qué trabajo hace esa fuerza?", [200, 400, 100, 25], "J", () => 50 * 8 * Math.cos(Math.PI / 3), R`$W = Fd\cos 60° = 50 \cdot 8 \cdot 0{,}5 = 200$ J.`);
num(E, "Una máquina hace un trabajo de 1200 J en un minuto. ¿Cuál es su potencia?", [20, 1200, 72000, 2], "W", () => 1200 / 60, R`$P = \frac{W}{t} = \frac{1200}{60} = 20$ W. El tiempo va en segundos.`);
num(E, R`Un carrito se suelta desde 5 m de altura y baja sin roce. ¿Con qué rapidez llega abajo? Usa $g = 10\ \text{m/s}^2$.`, [10, 50, 5, 100], "m/s", () => Math.sqrt(2 * g * 5), R`$mgh = \frac{1}{2}mv^2$, entonces $v = \sqrt{2 \cdot 10 \cdot 5} = 10$ m/s. La masa no influye.`);
num(E, "Un resorte de constante 200 N/m se comprime 0,1 m. ¿Cuánta energía guarda?", [1, 20, 2, 10], "J", () => 0.5 * 200 * 0.1 ** 2, R`$E = \frac{1}{2}kx^2 = \frac{1}{2} \cdot 200 \cdot 0{,}01 = 1$ J.`);
num(E, "Si un auto duplica su rapidez, ¿por cuánto se multiplica su energía cinética?", [4, 2, 8, 1], "", () => 2 ** 2, "La energía cinética depende del cuadrado de la rapidez. Por eso, al doble de rapidez, frenar cuesta cuatro veces más.");

const L = "Electricidad";
num(L, "Por una resistencia conectada a 24 V pasan 3 A. ¿Cuánto vale la resistencia?", [8, 72, 21, 0.125], "Ω", () => 24 / 3, R`Ley de Ohm: $R = \frac{V}{I} = \frac{24}{3} = 8\ \Omega$.`);
num(L, "¿Cuál es la resistencia equivalente del circuito de la figura?", [2, 9, 4.5, 18], "Ω", () => 1 / (1 / 6 + 1 / 3), R`Están en paralelo: $\frac{6 \cdot 3}{6 + 3} = 2\ \Omega$. Siempre da menos que la menor de las dos.`, paralelo);
num(L, "Tres resistencias de 4 Ω, 6 Ω y 10 Ω están en serie con una fuente de 40 V. ¿Qué corriente circula?", [2, 4, 10, 0.5], "A", () => 40 / (4 + 6 + 10), R`En serie se suman: $R = 20\ \Omega$, e $I = \frac{40}{20} = 2$ A.`);
num(L, "Un foco de 60 W está encendido 5 horas al día durante 30 días. ¿Cuánta energía consume?", [9, 90, 0.3, 1.8], "kWh", () => (60 * 5 * 30) / 1000, R`$60 \cdot 150 = 9000$ Wh, que son 9 kWh.`);
frac(L, "Si se duplica la distancia entre dos cargas, ¿por cuánto se multiplica la fuerza eléctrica entre ellas?", [[R`$\frac{1}{4}$`, 0.25], [R`$\frac{1}{2}$`, 0.5], ["$2$", 2], ["$4$", 4]], () => 1 / 2 ** 2, "La fuerza disminuye con el cuadrado de la distancia.");
num(L, "Por una resistencia de 20 Ω circulan 3 A. ¿Qué potencia disipa?", [180, 60, 120, 90], "W", () => 3 ** 2 * 20, R`$P = I^2R = 9 \cdot 20 = 180$ W.`);

const Q = "Fluidos y calor";
num(Q, R`¿Qué presión ejerce el agua a 10 m de profundidad, sin contar la atmósfera? Usa $\rho = 1000\ \text{kg/m}^3$ y $g = 10\ \text{m/s}^2$.`, [100, 10, 1000, 1], "kPa", () => (1000 * g * 10) / 1000, R`$P = \rho g h = 1000 \cdot 10 \cdot 10 = 100\,000$ Pa, que son 100 kPa.`);
num(Q, "¿Cuántos kelvin son 25 °C, redondeando a enteros?", [298, 248, 273, 77], "K", () => Math.round(25 + 273.15), R`$T = 25 + 273 = 298$ K.`);
num(Q, R`¿Cuánto calor hace falta para llevar 2 kg de agua de 20 °C a 70 °C? Usa $c = 4200\ \text{J/(kg·°C)}$.`, [420, 84, 588, 168], "kJ", () => (2 * 4200 * (70 - 20)) / 1000, R`$Q = mc\Delta T = 2 \cdot 4200 \cdot 50 = 420\,000$ J, que son 420 kJ.`);
num(Q, "Un bloque de 300 g ocupa 120 cm³. ¿Cuál es su densidad?", [2.5, 0.4, 36, 1.8], "g/cm³", () => 300 / 120, R`$\rho = \frac{m}{V} = \frac{300}{120} = 2{,}5\ \text{g/cm}^3$.`);
con(Q, "¿Cuándo flota un cuerpo macizo en un líquido?", ["Cuando su densidad es menor que la del líquido", "Cuando su masa es menor que la del líquido", "Cuando su volumen es pequeño", "Cuando su peso es menor que 1 N"], "Lo que cuenta es la densidad. Un tronco pesado flota en el agua y un clavo liviano se hunde.");
num(Q, "En la prensa hidráulica de la figura se empuja el pistón chico con 50 N. ¿Qué fuerza sale en el grande?", [1000, 2.5, 250, 500], "N", () => (50 / 10) * 200, R`La presión es la misma en los dos: $\frac{50}{10} = \frac{F}{200}$, entonces $F = 1000$ N.`, palancaHidraulica);
num(Q, "Se mezclan 3 kg de agua a 20 °C con 1 kg de agua a 80 °C, sin perder calor. ¿Cuál es la temperatura final?", [35, 50, 40, 60], "°C", () => (3 * 20 + 1 * 80) / (3 + 1), R`$T = \frac{3 \cdot 20 + 1 \cdot 80}{4} = 35$ °C. Queda más cerca de la que tenía más masa.`);

export default m.lista;
