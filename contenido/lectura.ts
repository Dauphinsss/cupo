import { materia } from "./base";
const m = materia("Comprensión lectora");
const { con } = m;
const I = "Ideas del texto";
const V = "Vocabulario en contexto";

const AGUA = "En el valle, la lluvia cae casi toda en cuatro meses. El resto del año, las familias dependen de pozos cada vez más hondos. Perforar más parece resolver el problema, pero lo aplaza: si se saca agua más rápido de lo que se repone, el nivel vuelve a bajar. Por eso algunas comunidades empezaron a cosechar la lluvia en pequeñas represas.";
con(I, `${AGUA}\n\n¿Cuál es la idea principal?`, ["Perforar más hondo no resuelve la falta de agua a largo plazo", "En el valle llueve todo el año", "Las represas son más caras que los pozos", "Las familias prefieren los pozos"], "El texto dice que perforar aplaza el problema y presenta otra salida. Los costos no se mencionan.");
con(I, `${AGUA}\n\nSegún el texto, ¿por qué baja el nivel de los pozos?`, ["Porque se saca agua más rápido de lo que se repone", "Porque los pozos están mal construidos", "Porque las represas retienen el agua", "Porque llueve demasiado"], "Lo dice de forma directa en la tercera oración.");
con(V, `${AGUA}\n\n¿Qué significa «aplaza» en el texto?`, ["Retrasa", "Soluciona", "Empeora", "Oculta"], "Aplazar es dejar algo para más adelante. Se opone a «resolver», que aparece justo antes.");
con(I, `${AGUA}\n\n¿Qué se puede deducir del texto?`, ["Guardar la lluvia ayuda a depender menos de los pozos", "Las represas ya resolvieron el problema", "Todas las comunidades tienen represas", "Los pozos se van a prohibir"], "Dice que algunas comunidades empezaron a hacerlo, no que ya lo hayan resuelto ni que lo hagan todas.");

const SUENO = "Muchos estudiantes creen que pasar la noche en vela antes de un examen les da ventaja. Los estudios sobre memoria sugieren lo contrario. Mientras dormimos, el cerebro ordena y fija lo que aprendimos en el día. Quien estudia sin dormir llega con más páginas leídas y menos ideas disponibles.";
con(I, `${SUENO}\n\n¿Qué defiende el autor?`, ["Dormir ayuda a recordar lo estudiado", "Hay que leer más páginas antes del examen", "Los exámenes deberían ser de noche", "Estudiar no sirve"], "Todo el texto lleva a esa conclusión: el sueño fija lo aprendido.");
con(V, `${SUENO}\n\n¿Qué quiere decir «en vela»?`, ["Sin dormir", "A oscuras", "Con prisa", "En silencio"], "Pasar la noche en vela es no dormir. El texto lo confirma con «quien estudia sin dormir».");
con(I, `${SUENO}\n\n¿Qué contrasta la última oración?`, ["Cantidad de lectura y capacidad de usar lo leído", "Leer de día y leer de noche", "Estudiantes buenos y malos", "Libros largos y cortos"], "Opone «más páginas leídas» a «menos ideas disponibles».");
con(I, `${SUENO}\n\n¿Cuál título resume mejor el texto?`, ["Dormir también es estudiar", "Cómo leer más rápido", "El miedo a los exámenes", "Historia de la memoria"], "Es el único que une el sueño con el aprendizaje.");

const FERIA = "La feria no es solo un lugar para comprar barato. Es también un sistema de confianza: la vendedora fía a quien conoce, guarda la mercadería del vecino y avisa cuando sube un precio. Esas reglas no están escritas en ninguna parte, y sin embargo casi todos las cumplen. Quien las rompe pierde algo más valioso que el dinero.";
con(I, `${FERIA}\n\n¿Qué es, según el texto, «algo más valioso que el dinero»?`, ["La confianza de los demás", "La mercadería", "El puesto en la feria", "El precio bajo"], "El texto describe la feria como un sistema de confianza, y eso es lo que se pierde.");
con(I, `${FERIA}\n\n¿Cómo son las reglas de la feria?`, ["No están escritas, pero se respetan", "Están escritas y nadie las cumple", "Las impone la policía", "Cambian cada semana"], "Lo dice en la tercera oración.");
con(V, `${FERIA}\n\n¿Qué significa «fía» en el texto?`, ["Entrega ahora y cobra después", "Regala", "Cobra de más", "Desconfía"], "Fiar es vender sin cobrar en el momento. Encaja con «a quien conoce».");
con(V, `${FERIA}\n\n¿Qué expresión puede reemplazar a «sin embargo» sin cambiar el sentido?`, ["a pesar de eso", "por lo tanto", "es decir", "además"], "Une dos ideas que parecen oponerse: no están escritas, pero se cumplen.");

const MAQUINA = "Se suele decir que las máquinas quitan trabajo. A veces ocurre. Pero la historia muestra algo más enredado: cuando el telar mecánico abarató la tela, la gente empezó a comprar más ropa, y aparecieron oficios que antes no existían. El problema no fue la falta de trabajo, sino que los nuevos empleos no siempre llegaron a quienes perdieron los viejos.";
con(I, `${MAQUINA}\n\n¿Cuál es la postura del autor?`, ["El efecto de las máquinas en el empleo no es simple", "Las máquinas siempre quitan trabajo", "Las máquinas nunca quitan trabajo", "El telar fue un error"], "Reconoce que a veces ocurre y luego agrega otro lado. Los extremos con «siempre» y «nunca» no coinciden.");
con(I, `${MAQUINA}\n\n¿Para qué menciona el telar mecánico?`, ["Para dar un ejemplo de su idea", "Para contar cómo se hace la ropa", "Para criticar la moda", "Para cambiar de tema"], "Es el caso histórico con el que apoya que el asunto es «más enredado».");
con(V, `${MAQUINA}\n\n¿Qué significa «enredado» en el texto?`, ["Complicado", "Antiguo", "Falso", "Injusto"], "Se opone a la idea simple del principio.");
con(I, `${MAQUINA}\n\nSegún el texto, ¿cuál fue el verdadero problema?`, ["Los nuevos empleos no llegaron a todos los que perdieron el suyo", "Desapareció la ropa", "Nadie compraba tela", "No surgieron oficios nuevos"], "Lo dice la última oración.");

export default m.lista;
