import type { Oficial } from "../src/db/esquema";

/**
 * Datos públicos del ingreso 2027, leídos de los documentos de cada facultad el 24 de diciembre de 2026.
 * `propuesto` dice qué no publica la facultad y puso Cupo. Cupo no tiene relación con la universidad.
 */
type Formato = {
  nombre: string; minutos: number; notaMinima: number; cupos: number | null; oficial: Oficial;
  /** Una línea con lo que la facultad sí publicó. */
  resumen: string;
  /** Cantidad de preguntas por tema. */
  plan: Record<string, Record<string, number>>;
};
const REVISADO = "2026-12-24";
const FCYT = { nombre: "Convocatoria FCyT 1-2027", url: "https://www.fcyt.umss.edu.bo/examen-de-ingreso-fcyt-1-2027/" };
const EXAMENES_FCYT = [
  { nombre: "Primera opción", dia: "2026-12-18" },
  { nombre: "Segunda opción", dia: "2027-01-27", inscripcion: "Formulario del 19 al 21 de enero" },
  { nombre: "Tercera opción", dia: "2027-02-05", inscripcion: "Formulario del 29 al 31 de enero" },
];

export const formatos: Formato[] = [
  {
    nombre: "Ciencias y Tecnología", resumen: "20 preguntas, 5 por materia", minutos: 120, notaMinima: 51, cupos: null,
    plan: {
      "Aritmética y Álgebra": { "Progresiones y sistemas": 3, Aritmética: 1, "Funciones y logaritmos": 1 },
      "Geometría y Trigonometría": { "Cónicas, identidades y figuras": 3, "Recta y circunferencia": 1, Trigonometría: 1 },
      Física: { "Problemas combinados": 3, Vectores: 1, Cinemática: 1 },
      Química: { "Cálculos combinados": 3, "Estructura atómica": 1, Nomenclatura: 1 },
    },
    oficial: {
      materias: "Aritmética-Álgebra, Geometría-Trigonometría, Física y Química", examenes: EXAMENES_FCYT, fuente: FCYT, revisado: REVISADO,
      confirmado: ["Las materias, las fechas y la nota mínima salen de la convocatoria.", "Son 20 preguntas, 5 por materia, como en los exámenes de julio de 2026."],
      propuesto: ["La duración: la convocatoria no la dice."],
    },
  },
  {
    nombre: "Biología y Biotecnología", resumen: "20 preguntas, 4 por materia", minutos: 120, notaMinima: 51, cupos: null,
    plan: {
      "Aritmética y Álgebra": { "Progresiones y sistemas": 3, Aritmética: 1 },
      "Geometría y Trigonometría": { "Cónicas, identidades y figuras": 3, Trigonometría: 1 },
      Física: { "Problemas combinados": 3, Cinemática: 1 },
      Química: { "Cálculos combinados": 3, "Estructura atómica": 1 },
      Biología: { "Moléculas y metabolismo": 2, Ecología: 1, Genética: 1 },
    },
    oficial: {
      materias: "Las cuatro de Tecnología, más Biología", examenes: EXAMENES_FCYT, fuente: FCYT, revisado: REVISADO,
      confirmado: ["Las materias, las fechas y la nota mínima salen de la convocatoria.", "Son 20 preguntas, 4 por materia, como en el examen de febrero de 2026."],
      propuesto: ["La duración: la convocatoria no la dice."],
    },
  },
  {
    nombre: "Medicina", resumen: "100 preguntas en 120 minutos. Entran 220", minutos: 120, notaMinima: 51, cupos: 220,
    plan: {
      "Aritmética y Álgebra": { Aritmética: 3, Álgebra: 3, "Funciones y logaritmos": 2 },
      "Geometría y Trigonometría": { Geometría: 3, Trigonometría: 3 },
      Física: { Cinemática: 3, Dinámica: 3, "Trabajo y energía": 3, "Fluidos y calor": 5 },
      Química: { "Estructura atómica": 4, Estequiometría: 4, Soluciones: 3, "Reacciones y pH": 3 },
      "Comprensión lectora": { "Ideas del texto": 10, "Vocabulario en contexto": 4 },
      Biología: { "La célula": 9, Genética: 6 },
      Morfofunción: { "Huesos y músculos": 5, "Corazón y respiración": 5, "Digestión, riñón y hormonas": 5 },
      "Educación en salud e investigación": { "Promoción y prevención": 7, "Método de investigación": 7 },
    },
    oficial: {
      materias: "Matemáticas, Física, Química, Comprensión lectora, Biología celular, Morfofunción, Educación en salud e investigación",
      examenes: [{ nombre: "Examen único", dia: "2027-01-19", hora: "9:00", inscripcion: "La inscripción cerró el 13 de diciembre" }],
      fuente: { nombre: "Lineamientos de la PSA de Medicina 2027", url: "https://med.umss.edu.bo/lineamientos-facultativos-para-la-organizacion-y-desarrollo-de-la-prueba-de-suficiencia-academica-psa-carrera-de-medicina-gestion-2027-facultad-de-medicina/" },
      revisado: REVISADO,
      confirmado: ["Son 100 preguntas en 120 minutos, con una sola respuesta correcta.", "Se aprueba con 51 y entran como máximo 220, por orden de nota."],
      propuesto: ["Cuántas preguntas van de cada área: la facultad solo dice que es proporcional."],
    },
  },
  {
    nombre: "Ciencias Económicas", resumen: "Matemáticas 40 %, Fundamentos 30 %, Razonamiento 30 %", minutos: 90, notaMinima: 51, cupos: null,
    plan: {
      "Aritmética y Álgebra": { Aritmética: 5, Álgebra: 6, "Funciones y logaritmos": 5, "Probabilidad y conteo": 4 },
      "Fundamentos económicos": { Economía: 5, Contabilidad: 5, Administración: 5 },
      "Razonamiento verbal y lógico": { "Razonamiento lógico": 8, "Razonamiento verbal": 7 },
    },
    oficial: {
      materias: "Matemáticas, Fundamentos de las Ciencias Económicas, Contables y Administrativas, Razonamiento verbal y lógico",
      examenes: [
        { nombre: "Primera opción", dia: "2027-01-11", inscripcion: "Formulario hasta el 7 de enero" },
        { nombre: "Segunda opción", dia: "2027-02-02", inscripcion: "Formulario del 12 al 28 de enero" },
      ],
      fuente: { nombre: "Convocatoria PSA Económicas 1-2027", url: "https://new.fce.umss.edu.bo/pages/ConvocatoriaPre" }, revisado: REVISADO,
      confirmado: ["Matemáticas vale 40 %, Fundamentos 30 % y Razonamiento 30 %.", "Si hay más aprobados que lugares, entran las notas más altas."],
      propuesto: ["El número de preguntas, la duración y la nota mínima: la convocatoria no los dice. Se usa 51, como en las demás."],
    },
  },
  {
    nombre: "Farmacia y Bioquímica", resumen: "Matemáticas, Física, Química y Biología", minutos: 90, notaMinima: 51, cupos: null,
    plan: {
      "Aritmética y Álgebra": { Aritmética: 2, Álgebra: 3 },
      "Geometría y Trigonometría": { Geometría: 3, Trigonometría: 2 },
      Física: { Cinemática: 2, Dinámica: 2, "Trabajo y energía": 2, Electricidad: 2, "Fluidos y calor": 2 },
      Química: { "Estructura atómica": 2, Estequiometría: 3, Soluciones: 2, "Reacciones y pH": 3 },
      Biología: { "La célula": 3, Genética: 2, "Cuerpo humano": 3, Ecología: 1, "Evolución y clasificación": 1 },
    },
    oficial: {
      materias: "Matemáticas, Física, Química y Biología",
      examenes: [{ nombre: "Examen único", dia: "2027-02-10", inscripcion: "Inscripción del 28 de enero al 3 de febrero" }],
      fuente: { nombre: "Convocatoria PSA Farmacia y Bioquímica 2027", url: "https://www.bio.umss.edu.bo/admconvocatoria" }, revisado: REVISADO,
      confirmado: ["Las materias y las fechas salen de la convocatoria.", "La nota mínima de 51 sale de las preguntas frecuentes de la facultad."],
      propuesto: ["El número de preguntas y la duración: la convocatoria no los dice."],
    },
  },
];
