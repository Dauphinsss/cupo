import { materia } from "./base";
const R = String.raw;
const m = materia("Fundamentos económicos");
const { con, num } = m;

const E = "Economía";
con(E, "¿Qué es el costo de oportunidad?", ["Lo que se deja de ganar al elegir una opción", "El precio de venta de un producto", "El costo de abrir un negocio", "Una multa por pagar tarde"], "Si usas tu tarde para trabajar, el costo de oportunidad es lo mejor que podrías haber hecho con ese tiempo.");
con(E, "Si sube el precio de un producto y lo demás no cambia, ¿qué suele pasar con la cantidad que compra la gente?", ["Disminuye", "Aumenta", "No cambia nunca", "Se duplica"], "Es la ley de la demanda.");
con(E, "Hay sequía y se cosecha menos papa. ¿Qué se espera que pase con su precio?", ["Que suba", "Que baje", "Que no cambie", "Que desaparezca"], "Baja la oferta y la gente quiere comprar lo mismo.");
con(E, "¿Qué es la inflación?", ["El aumento general y sostenido de los precios", "La subida del precio de un solo producto", "La caída de las ventas", "El aumento de los sueldos"], "Si solo sube el tomate, no es inflación.");
con(E, "¿Qué mide el producto interno bruto?", ["El valor de los bienes y servicios finales producidos en un país", "El dinero que guardan los bancos", "La deuda del Estado", "El número de empresas"], "Se cuenta lo producido dentro del país en un período, por lo general un año.");
con(E, "¿Cómo se llama el mercado con un solo vendedor?", ["Monopolio", "Oligopolio", "Competencia perfecta", "Monopsonio"], "En el oligopolio hay pocos vendedores. En el monopsonio hay un solo comprador.");
num(E, "Un sueldo sube 5 % en un año en que los precios suben 8 %. ¿En cuántos puntos cambió, más o menos, lo que se puede comprar con él?", [-3, 3, 13, -13], "puntos", () => 5 - 8, "El sueldo creció menos que los precios. Alcanza para casi 3 % menos.");

const C = "Contabilidad";
con(C, "¿Cuál es la ecuación contable básica?", ["Activo = Pasivo + Patrimonio", "Activo = Pasivo − Patrimonio", "Pasivo = Activo + Patrimonio", "Patrimonio = Activo + Pasivo"], "Todo lo que tiene la empresa se financió con deudas o con aportes de sus dueños.");
num(C, "Una empresa tiene activos por 80.000 Bs y deudas por 30.000 Bs. ¿Cuál es su patrimonio?", [50000, 110000, 30000, 80000], "Bs", () => 80000 - 30000, R`Patrimonio $=$ activo $-$ pasivo $= 80\,000 - 30\,000$.`);
con(C, "¿Cuál de estas cuentas es un pasivo?", ["Préstamo bancario por pagar", "Caja", "Mercaderías", "Clientes por cobrar"], "Un pasivo es una deuda. Las otras tres son activos.");
num(C, "Una tienda vende por 12.000 Bs. La mercadería le costó 7.000 Bs y tuvo 2.000 Bs de gastos. ¿Cuál fue su utilidad?", [3000, 5000, 10000, 12000], "Bs", () => 12000 - 7000 - 2000, "Ventas menos costo da 5.000 Bs de ganancia bruta. Al restar los gastos quedan 3.000 Bs.");
con(C, "¿Qué muestra el balance general?", ["Lo que la empresa tiene y debe en una fecha", "Las ventas de cada día", "La lista de empleados", "Los planes del próximo año"], "Es una foto de un momento. El estado de resultados cubre un período.");
num(C, "Una máquina cuesta 24.000 Bs, dura 8 años y no tiene valor al final. ¿Cuánto se deprecia por año en línea recta?", [3000, 2400, 8000, 192000], "Bs", () => 24000 / 8, R`$\frac{24\,000}{8} = 3000$ Bs por año.`);
con(C, "¿Qué documento prueba una venta y permite calcular los impuestos?", ["La factura", "El presupuesto", "La cotización", "El organigrama"], "La cotización y el presupuesto son anteriores a la venta y no la prueban.");

const A = "Administración";
con(A, "¿Cuál es el orden clásico del proceso administrativo?", ["Planificar, organizar, dirigir y controlar", "Dirigir, controlar, planificar y organizar", "Controlar, planificar, dirigir y organizar", "Organizar, controlar, dirigir y planificar"], "Primero se decide qué hacer, luego se reparten recursos y tareas, se conduce y se revisa.");
con(A, "¿Qué representa un organigrama?", ["La estructura de una organización y sus relaciones", "Las ventas por mes", "El recorrido del dinero", "La historia de la empresa"], "Muestra áreas, cargos y quién depende de quién.");
con(A, "En un análisis FODA, ¿qué es una amenaza?", ["Un factor externo que puede perjudicar", "Una debilidad interna", "Un error del gerente", "Una ventaja frente a otros"], "Fortalezas y debilidades son internas. Oportunidades y amenazas vienen de afuera.");
con(A, "¿Cuál de estos objetivos está mejor planteado?", ["Aumentar las ventas 10 % en seis meses", "Vender más", "Ser los mejores", "Mejorar la empresa"], "Se puede medir y tiene plazo.");
con(A, "¿Qué es delegar?", ["Encargar una tarea con la autoridad para hacerla", "Dejar de ser responsable", "Contratar a alguien más", "Repetir el trabajo de otro"], "Quien delega sigue respondiendo por el resultado.");
con(A, "Una empresa hace lo mismo con menos recursos. ¿Qué mejoró?", ["Su eficiencia", "Su eficacia", "Su tamaño", "Su publicidad"], "Eficacia es lograr el objetivo. Eficiencia, lograrlo gastando menos.");

export default m.lista;
