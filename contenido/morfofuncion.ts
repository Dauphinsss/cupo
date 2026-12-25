import { materia } from "./base";
const m = materia("Morfofunción");
const { con, num } = m;

const H = "Huesos y músculos";
con(H, "¿Cuál es el hueso más largo del cuerpo humano?", ["Fémur", "Tibia", "Húmero", "Peroné"], "El fémur va de la cadera a la rodilla y soporta el peso del cuerpo.");
con(H, "¿Qué tipo de músculo se mueve por voluntad propia?", ["Músculo esquelético", "Músculo liso", "Músculo cardíaco", "Ninguno"], "El liso, como el del intestino, y el cardíaco trabajan sin que lo decidamos.");
con(H, "¿Qué estructura une un músculo con un hueso?", ["Tendón", "Ligamento", "Cartílago", "Menisco"], "El ligamento une hueso con hueso.");
con(H, "¿Dónde se producen los glóbulos rojos en un adulto?", ["En la médula ósea roja", "En el hígado", "En el bazo", "En los riñones"], "La médula roja está sobre todo en huesos planos, como el esternón y la cadera. El riñón solo envía la señal para producirlos.");
con(H, "¿Qué huesos protegen el corazón y los pulmones?", ["Las costillas y el esternón", "La clavícula y el omóplato", "La pelvis", "Las vértebras lumbares"], "Junto con las vértebras torácicas forman la caja torácica.");

const C = "Corazón y respiración";
con(C, "¿Qué vaso lleva sangre con oxígeno de los pulmones al corazón?", ["Las venas pulmonares", "Las arterias pulmonares", "La vena cava superior", "La aorta"], "Se llaman venas porque llegan al corazón, aunque su sangre lleve oxígeno.");
con(C, "¿Dónde nace el impulso que marca el ritmo del corazón?", ["En el nódulo sinusal", "En el ventrículo izquierdo", "En la válvula mitral", "En la aorta"], "Está en la aurícula derecha y funciona como un marcapasos natural.");
con(C, "¿Qué músculo hace el mayor trabajo al inspirar en reposo?", ["El diafragma", "El trapecio", "El recto del abdomen", "El pectoral mayor"], "Al contraerse baja y agranda el tórax, y el aire entra.");
con(C, "¿Qué impide que la sangre del ventrículo izquierdo regrese a la aurícula?", ["La válvula mitral", "La válvula tricúspide", "La válvula aórtica", "El tabique"], "La tricúspide cumple lo mismo en el lado derecho.");
num(C, "Una persona respira 15 veces por minuto y mueve 0,5 L de aire cada vez. ¿Cuánto aire mueve por minuto?", [7.5, 30, 15.5, 3], "L", () => 15 * 0.5, "La ventilación por minuto es la frecuencia por el volumen de cada respiración.");

const D = "Digestión, riñón y hormonas";
con(D, "¿Qué órgano produce la bilis?", ["El hígado", "La vesícula biliar", "El páncreas", "El estómago"], "La vesícula solo la guarda y la libera cuando llegan las grasas.");
con(D, "¿Qué glándula controla a varias otras glándulas del cuerpo?", ["La hipófisis", "La tiroides", "El timo", "Las suprarrenales"], "Está en la base del cerebro y responde al hipotálamo.");
con(D, "¿Qué hormona hace que el riñón retenga agua?", ["La antidiurética", "La insulina", "La tiroxina", "El glucagón"], "Cuando falta agua, aumenta, y la orina sale más concentrada.");
con(D, "¿Qué parte del sistema nervioso coordina el equilibrio y los movimientos finos?", ["El cerebelo", "El bulbo raquídeo", "La médula espinal", "El hipotálamo"], "El bulbo raquídeo se encarga de funciones como respirar y mantener el pulso.");
con(D, "¿Dónde empieza la digestión de los almidones?", ["En la boca", "En el estómago", "En el intestino delgado", "En el intestino grueso"], "La saliva tiene una enzima, la amilasa, que empieza a romperlos.");

export default m.lista;
