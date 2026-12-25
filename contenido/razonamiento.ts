import { materia } from "./base";
const R = String.raw;
const m = materia("Razonamiento verbal y lógico");
const { con, num } = m;

const L = "Razonamiento lógico";
num(L, "¿Qué número sigue? 3, 6, 12, 24, …", [48, 36, 30, 27], "", () => { let a = 3; for (let i = 1; i < 5; i++) a *= 2; return a; }, "Cada número es el doble del anterior.");
num(L, "¿Qué número sigue? 2, 5, 10, 17, 26, …", [37, 35, 36, 34], "", () => 6 ** 2 + 1, R`Las diferencias son 3, 5, 7 y 9, así que sigue 11. También es $n^2 + 1$.`);
con(L, "Todos los médicos estudiaron biología. Rosa es médica. ¿Qué se concluye?", ["Rosa estudió biología", "Todos los que estudiaron biología son médicos", "Rosa enseña biología", "Nada"], "Si vale para todos los médicos, vale para Rosa. Lo contrario no se puede afirmar.");
con(L, "Si llueve, la calle se moja. La calle no está mojada. ¿Qué se concluye?", ["No llovió", "Llovió poco", "Va a llover", "Nada"], "Si hubiera llovido, estaría mojada. Como no lo está, no llovió.");
con(L, "¿Cuál es la negación de «todos los alumnos aprobaron»?", ["Al menos un alumno no aprobó", "Ningún alumno aprobó", "Todos reprobaron", "Algunos alumnos aprobaron"], "Basta un caso contrario para que «todos» sea falso.");
con(L, "Ana es mayor que Beto. Carla es menor que Beto. ¿Quién es el menor?", ["Carla", "Ana", "Beto", "No se puede saber"], "El orden es Ana, Beto y Carla.");
num(L, "En una fila, Luis es el quinto contando desde adelante y también desde atrás. ¿Cuántas personas hay?", [9, 10, 11, 5], "", () => 4 + 1 + 4, "Hay 4 delante, 4 detrás y Luis.");
num(L, "Si ayer fue el día anterior al martes, ¿cuántos días faltan hoy para el sábado?", [4, 3, 5, 6], "días", () => { const hoy = 2; return 6 - hoy; }, "Ayer fue lunes, así que hoy es martes. Del martes al sábado van 4 días.");
num(L, "Tres amigos se dan la mano una vez entre todos y son 3 saludos. ¿Cuántos saludos hay con 6 amigos?", [15, 12, 6, 30], "", () => { let k = 0; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) k++; return k; }, R`Cada uno saluda a 5, y cada saludo se cuenta dos veces: $\frac{6 \cdot 5}{2} = 15$.`);
con(L, "En una caja hay medias blancas y negras mezcladas. A oscuras, ¿cuántas hay que sacar para tener seguro un par del mismo color?", ["3", "2", "4", "Depende de cuántas haya"], "Con dos colores, a la tercera media alguno se repite.");

const V = "Razonamiento verbal";
con(V, "Completa la analogía: libro es a leer como cuchillo es a…", ["cortar", "cocina", "metal", "filo"], "Es la relación entre un objeto y para qué sirve.");
con(V, "Completa la analogía: pétalo es a flor como rueda es a…", ["bicicleta", "redondo", "camino", "girar"], "Es la relación entre una parte y el todo.");
con(V, "¿Cuál es el sinónimo de «efímero»?", ["Pasajero", "Eterno", "Débil", "Hermoso"], "Efímero es lo que dura muy poco.");
con(V, "¿Cuál es el antónimo de «escaso»?", ["Abundante", "Pobre", "Pequeño", "Raro"], "Escaso es que hay poco. Lo contrario es que haya mucho.");
con(V, "¿Qué palabra no pertenece al grupo?", ["Ladrillo", "Carpintero", "Albañil", "Plomero"], "Las otras tres son oficios.");
con(V, "Completa: «Estudió toda la semana; ___, aprobó sin dificultad».", ["por eso", "sin embargo", "aunque", "en cambio"], "La segunda parte es consecuencia de la primera.");
con(V, "Completa: «El proyecto era bueno, ___ no consiguió apoyo».", ["pero", "porque", "así que", "por lo tanto"], "Une dos ideas que se oponen.");
con(V, "¿Qué oración está bien escrita?", ["Hubo muchos problemas en el examen", "Hubieron muchos problemas en el examen", "Habían muchos problemas en el examen", "Han habido muchos problemas en el examen"], "Cuando «haber» indica existencia va siempre en singular.");
con(V, "¿Qué quiere decir «le dieron gato por liebre»?", ["Lo engañaron con algo de menor valor", "Le regalaron un animal", "Le cobraron de menos", "Le hicieron una broma"], "Se usa cuando alguien recibe algo peor de lo que le ofrecieron.");
con(V, "Ordena para formar una idea: 1) por eso llegó tarde, 2) el bus se descompuso, 3) y tuvo que caminar.", ["2, 3, 1", "1, 2, 3", "3, 1, 2", "2, 1, 3"], "Primero la causa, luego lo que tuvo que hacer y al final la consecuencia.");

export default m.lista;
