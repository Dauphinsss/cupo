import { materia } from "./base";
const m = materia("Educación en salud e investigación");
const { con, num } = m;

const P = "Promoción y prevención";
con(P, "¿Cuál de estas acciones es prevención primaria?", ["Vacunar a niños sanos", "Operar una apendicitis", "Hacer rehabilitación tras una fractura", "Tratar una neumonía"], "La prevención primaria evita que la enfermedad aparezca.");
con(P, "¿A qué nivel de prevención pertenece un examen para detectar cáncer antes de que dé síntomas?", ["Secundaria", "Primaria", "Terciaria", "Ninguno"], "La secundaria busca detectar y tratar temprano. La terciaria reduce las secuelas.");
con(P, "Según la Organización Mundial de la Salud, ¿qué es la salud?", ["Un estado de bienestar físico, mental y social", "La ausencia de enfermedades", "Tener un peso adecuado", "No necesitar medicamentos"], "La definición va más allá de no estar enfermo.");
con(P, "¿Qué medida corta mejor la transmisión del Chagas dentro de una casa?", ["Eliminar las vinchucas y mejorar paredes y techos", "Hervir el agua", "Usar barbijo", "Lavar la ropa con agua caliente"], "El parásito llega sobre todo por la vinchuca, que se esconde en grietas de paredes y techos.");
con(P, "¿Cuál es un determinante social de la salud?", ["El acceso a agua potable", "El grupo sanguíneo", "La estatura", "El color de los ojos"], "Son las condiciones en que las personas nacen, viven y trabajan.");
con(P, "¿Qué se busca con la promoción de la salud?", ["Que las personas tengan más control sobre su salud", "Vender medicamentos", "Atender solo emergencias", "Reemplazar a los hospitales"], "Va antes de la enfermedad e incluye entornos, hábitos y políticas.");
con(P, "¿Cómo se llama el aumento inusual de casos de una enfermedad en un lugar y un tiempo determinados?", ["Epidemia", "Endemia", "Pandemia", "Prevalencia"], "Endemia es que esté presente de forma habitual en una zona. Pandemia, que se extienda por muchos países.");
con(P, "¿Qué práctica reduce más las diarreas en niños?", ["Lavarse las manos con agua y jabón", "Tomar vitamina C", "Dormir más horas", "Evitar el frío"], "Muchas diarreas se transmiten por manos, agua y alimentos contaminados.");

const I = "Método de investigación";
con(I, "¿Qué es una hipótesis?", ["Una respuesta posible que se puede poner a prueba", "Una ley comprobada", "El resumen de un estudio", "La lista de fuentes"], "Si no hay forma de comprobar que es falsa, no sirve como hipótesis científica.");
con(I, "Se estudia si dormir poco baja las notas. ¿Cuál es la variable independiente?", ["Las horas de sueño", "Las notas", "La edad de los alumnos", "El colegio"], "Es la que se supone causa el efecto. La dependiente son las notas.");
con(I, "¿Para qué sirve un grupo de control?", ["Para comparar con quienes no recibieron el tratamiento", "Para reemplazar a quienes abandonan", "Para vigilar a los investigadores", "Para aumentar la muestra"], "Sin comparación no se sabe si el cambio se debe al tratamiento.");
con(I, "En un estudio doble ciego, ¿quién sabe qué tratamiento recibe cada persona mientras dura?", ["Ni los participantes ni quienes los evalúan", "Solo los participantes", "Solo los médicos", "Todos"], "Así las expectativas de unos y otros no alteran el resultado.");
con(I, "¿Qué documento firma una persona antes de participar en un estudio?", ["El consentimiento informado", "La historia clínica", "El alta médica", "La receta"], "Explica riesgos y beneficios, y la persona puede retirarse cuando quiera.");
num(I, "En una comunidad de 2.000 personas aparecen 50 casos nuevos en un año. ¿Cuál es la incidencia por cada 1.000 habitantes?", [25, 50, 40, 100], "", () => (50 / 2000) * 1000, "La incidencia cuenta solo los casos nuevos en un período: 50 de 2.000 equivalen a 25 de cada 1.000.");
con(I, "¿Qué muestra representa mejor a un colegio de 1.000 alumnos?", ["100 alumnos elegidos al azar de todos los cursos", "Los 100 alumnos con mejores notas", "100 voluntarios", "Todos los de un solo curso"], "Al azar, cada alumno tiene la misma probabilidad de salir elegido.");
con(I, "Dos cosas aumentan a la vez. ¿Qué se puede concluir?", ["Que están relacionadas, pero no que una cause la otra", "Que la primera causa la segunda", "Que la segunda causa la primera", "Que es un error de medición"], "Puede haber un tercer factor que haga crecer a las dos.");

export default m.lista;
