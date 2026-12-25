import { materia } from "./base";
import { cadena } from "./figuras";
const R = String.raw;
const m = materia("Biología");
const { con, num, frac } = m;

const C = "La célula";
con(C, "¿En qué organelo se produce la mayor parte del ATP de una célula animal?", ["Mitocondria", "Ribosoma", "Lisosoma", "Núcleo"], "En la mitocondria ocurren el ciclo de Krebs y la cadena respiratoria, que dan casi todo el ATP.");
con(C, "¿Dónde ocurre la fotosíntesis en una célula vegetal?", ["En los cloroplastos", "En las mitocondrias", "En la vacuola", "En la pared celular"], "Los cloroplastos tienen clorofila, que capta la luz.");
con(C, "¿Qué distingue a una célula procariota de una eucariota?", ["No tiene núcleo rodeado por membrana", "No tiene ADN", "No tiene membrana celular", "No tiene ribosomas"], "Las procariotas, como las bacterias, sí tienen ADN y ribosomas, pero el ADN está libre en el citoplasma.");
con(C, "Una célula se pone en agua muy salada. ¿Qué pasa con el agua de la célula?", ["Sale, y la célula se encoge", "Entra, y la célula se hincha", "No se mueve", "Entra junto con la sal"], "Por ósmosis, el agua va hacia donde hay más soluto. En este caso, hacia afuera.");
num(C, "Una célula de 46 cromosomas se divide por mitosis. ¿Cuántos cromosomas tiene cada célula hija?", [46, 23, 92, 12], "", () => (46 * 2) / 2, "La mitosis duplica los cromosomas y los reparte por igual: cada hija queda como la original.");
num(C, "Una célula de 46 cromosomas se divide por meiosis. ¿Cuántos cromosomas tiene cada gameto?", [23, 46, 92, 12], "", () => (46 * 2) / 4, "Se duplican una vez y se reparten en dos divisiones, entre cuatro células.");
con(C, "¿Cuál es la función de los ribosomas?", ["Fabricar proteínas", "Digerir desechos", "Guardar agua", "Copiar el ADN"], "Los ribosomas leen el ARN mensajero y unen los aminoácidos en ese orden.");

con(C, "¿Qué organelo modifica, empaca y envía las proteínas?", ["Aparato de Golgi", "Mitocondria", "Lisosoma", "Cloroplasto"], "Recibe las proteínas del retículo, las termina y las manda en vesículas a su destino.");
con(C, "¿Qué moléculas forman la doble capa de la membrana celular?", ["Fosfolípidos", "Ácidos nucleicos", "Azúcares simples", "Sales minerales"], "Tienen una parte que se acerca al agua y otra que la evita, y por eso se ordenan en dos capas.");
con(C, "¿Qué transporte a través de la membrana gasta energía de la célula?", ["El transporte activo", "La difusión simple", "La ósmosis", "La difusión facilitada"], "Lleva sustancias de donde hay menos a donde hay más, y para eso gasta ATP.");

const G = "Genética";
num(G, "En el cruce Aa × Aa, ¿qué porcentaje de la descendencia se espera que sea aa?", [25, 50, 75, 100], "%", () => { let k = 0; for (const x of "Aa") for (const y of "Aa") if (x + y === "aa") k++; return (k / 4) * 100; }, "Las combinaciones son AA, Aa, aA y aa: una de cuatro.");
con(G, "Una cadena de ADN dice A-T-G-C-C. ¿Cuál es su cadena complementaria?", ["T-A-C-G-G", "A-T-G-C-C", "U-A-C-G-G", "T-A-G-C-C"], "La A va con la T y la G con la C. El uracilo aparece en el ARN, no en el ADN.");
num(G, "En una molécula de ADN, el 30 % de las bases es adenina. ¿Qué porcentaje es guanina?", [20, 30, 40, 70], "%", () => (100 - 2 * 30) / 2, "Hay tanta timina como adenina: 60 % entre las dos. El 40 % que queda se reparte entre guanina y citosina.");
num(G, "¿Cuántos aminoácidos corresponden a 90 nucleótidos de ARN mensajero, sin contar codones de parada?", [30, 90, 45, 270], "", () => 90 / 3, "Cada codón tiene 3 nucleótidos y corresponde a un aminoácido.");
num(G, "La hemofilia es recesiva y está en el cromosoma X. Si la madre es portadora y el padre no la tiene, ¿qué porcentaje de los hijos varones se espera que la tenga?", [50, 25, 100, 75], "%", () => { const madre = ["X", "x"]; return (madre.filter((x) => x === "x").length / madre.length) * 100; }, "El varón recibe su único X de la madre. La mitad de las veces será el que lleva la hemofilia.");
frac(G, "En el cruce AaBb × AaBb, con genes independientes, ¿qué proporción se espera que sea aabb?", [[R`$\frac{1}{16}$`, 1 / 16], [R`$\frac{1}{4}$`, 1 / 4], [R`$\frac{3}{16}$`, 3 / 16], [R`$\frac{9}{16}$`, 9 / 16]], () => { const gam = ["AB", "Ab", "aB", "ab"]; let k = 0; for (const x of gam) for (const y of gam) if (x === "ab" && y === "ab") k++; return k / 16; }, R`$\frac{1}{4} \cdot \frac{1}{4} = \frac{1}{16}$.`);
con(G, "¿Qué base del ARN ocupa el lugar de la timina?", ["Uracilo", "Adenina", "Citosina", "Guanina"], "En el ARN, la adenina se aparea con el uracilo.");

const H = "Cuerpo humano";
con(H, "¿Qué cavidad del corazón impulsa la sangre hacia todo el cuerpo?", ["Ventrículo izquierdo", "Ventrículo derecho", "Aurícula izquierda", "Aurícula derecha"], "El ventrículo izquierdo la envía por la aorta. El derecho la manda solo a los pulmones.");
con(H, "¿Qué hormona baja la glucosa en la sangre?", ["Insulina", "Glucagón", "Adrenalina", "Tiroxina"], "La insulina hace que las células tomen glucosa. El glucagón hace lo contrario.");
con(H, "¿Cuál es la unidad que filtra la sangre en el riñón?", ["Nefrona", "Neurona", "Alvéolo", "Hepatocito"], "Cada riñón tiene alrededor de un millón de nefronas.");
con(H, "¿Dónde pasa el oxígeno del aire a la sangre?", ["En los alvéolos", "En la tráquea", "En los bronquios", "En la laringe"], "Los alvéolos tienen paredes muy finas, rodeadas de capilares.");
num(H, "Un corazón late 70 veces por minuto e impulsa 80 mL en cada latido. ¿Cuántos litros impulsa por minuto?", [5.6, 8.75, 56, 1.5], "L", () => (70 * 80) / 1000, R`$70 \cdot 80 = 5600$ mL, que son 5,6 L.`);
con(H, "¿Qué células transportan el oxígeno en la sangre?", ["Glóbulos rojos", "Glóbulos blancos", "Plaquetas", "Neuronas"], "Los glóbulos rojos contienen hemoglobina, que se une al oxígeno.");
con(H, "¿Dónde se absorbe la mayor parte de los nutrientes?", ["En el intestino delgado", "En el estómago", "En el intestino grueso", "En el esófago"], "Sus vellosidades le dan una superficie muy grande. El intestino grueso absorbe sobre todo agua.");

const E = "Ecología";
num(E, "Los productores de un ecosistema tienen 10.000 kJ. Si a cada nivel pasa el 10 %, ¿cuánta energía llega al consumidor secundario?", [100, 1000, 10, 9000], "kJ", () => Math.round(10000 * 0.1 * 0.1), "Al consumidor primario llegan 1.000 kJ y al secundario 100 kJ.");
con(E, "¿Qué relación hay entre la abeja que toma néctar y la flor que poliniza?", ["Mutualismo", "Parasitismo", "Depredación", "Competencia"], "Las dos se benefician: una come y la otra se reproduce.");
con(E, "¿Qué organismos devuelven al suelo los nutrientes de los restos de seres vivos?", ["Descomponedores", "Productores", "Consumidores primarios", "Depredadores"], "Son sobre todo hongos y bacterias.");
num(E, "En una población de 200 vicuñas nacen 50, mueren 30, llegan 10 y se van 5. ¿Cuántas quedan?", [225, 220, 245, 215], "", () => 200 + 50 - 30 + 10 - 5, R`$200 + 50 - 30 + 10 - 5 = 225$.`);
con(E, "En la cadena de la figura, ¿qué lugar ocupa la rana?", ["Consumidor secundario", "Consumidor primario", "Productor", "Descomponedor"], "El pasto produce, el chapulín come pasto y es consumidor primario. La rana come al chapulín.", cadena);
con(E, "¿Qué es el nicho ecológico de una especie?", ["El papel que cumple y los recursos que usa", "El lugar físico donde vive", "El número de individuos", "El conjunto de sus depredadores"], "El lugar donde vive es su hábitat. El nicho incluye qué come, cuándo está activa y con quién se relaciona.");
con(E, "¿Qué gas se libera al quemar gasolina y aumenta el efecto invernadero?", ["Dióxido de carbono", "Oxígeno", "Nitrógeno", "Argón"], "El carbono del combustible se une al oxígeno del aire y forma dióxido de carbono.");

const V = "Evolución y clasificación";
con(V, "¿Qué plantea la selección natural?", ["Dejan más descendencia los individuos con rasgos ventajosos en su ambiente", "Los individuos cambian su cuerpo porque lo necesitan", "Sobrevive siempre el más fuerte", "Las especies no cambian"], "Los rasgos que ayudan en un ambiente se vuelven más comunes con las generaciones. No es cuestión de fuerza ni de voluntad.");
con(V, R`El nombre científico del puma es Puma concolor. ¿Qué indica la primera palabra?`, ["El género", "La especie", "La familia", "El orden"], "Primero va el género, con mayúscula. Las dos palabras juntas nombran la especie.");
con(V, "¿Cuál de estos pares es un ejemplo de órganos homólogos?", ["El brazo humano y el ala del murciélago", "El ala del ave y el ala de la mosca", "El ojo del pulpo y el ojo humano", "La aleta del tiburón y la del delfín"], "Los homólogos tienen el mismo origen, aunque cumplan funciones distintas. Las alas de aves y moscas cumplen la misma función, pero no comparten origen.");
con(V, "¿Qué característica tienen los hongos?", ["Tienen pared de quitina y no hacen fotosíntesis", "Tienen pared de celulosa y hacen fotosíntesis", "Son todos microscópicos", "No tienen núcleo"], "Absorben su alimento de otros seres u organismos muertos. Por eso no son plantas.");
con(V, "Según el concepto biológico, ¿cuándo dos individuos son de la misma especie?", ["Cuando pueden tener descendencia fértil entre sí", "Cuando se parecen mucho", "Cuando viven en el mismo lugar", "Cuando comen lo mismo"], "El caballo y el burro tienen crías, pero la mula casi nunca es fértil: son especies distintas.");
con(V, "¿Cuál de estas categorías agrupa a más especies?", ["Reino", "Familia", "Género", "Orden"], "De mayor a menor: reino, filo, clase, orden, familia, género y especie.");

export default m.lista;
