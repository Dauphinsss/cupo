import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { formatos } from "../../contenido/umss";

/** Palabras de informática que ni los alumnos ni los institutos tienen por qué conocer. */
const TECNICAS = /\b(servidor(es)?|dispositivos?|sincroniz\w*|recarg(a|ar|ue|ues)|navegador|latex|katex|base de datos|cach[eé]|conexi[oó]n|csv|formato json|token|url|api|sesi[oó]n|caracteres)\b/i;

const archivos = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(join(d, e.name)) : /\.tsx?$/.test(e.name) ? [join(d, e.name)] : []));

/** Lo que se lee en pantalla: textos entre comillas o entre etiquetas, con al menos dos palabras. */
function aLaVista(codigo: string) {
  const limpio = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1").replace(/^import .*$/gm, "").replace(/throw new Error\(.*$/gm, "").replace(/console\.\w+\(.*$/gm, "");
  return [...limpio.matchAll(/"([^"\n]*)"|`([^`]*)`|>([^<>{}]+)</g)].map((m) => (m[1] ?? m[2] ?? m[3])!.replace(/\$\{[^}]*\}/g, " ").trim()).filter((t) => /^[¿¡]?[A-ZÁÉÍÓÚÑ].*\s\S/.test(t));
}

it("las pantallas no usan palabras técnicas", () => {
  const mal = archivos("src").flatMap((a) => aLaVista(readFileSync(a, "utf8")).filter((t) => TECNICAS.test(t)).map((t) => `${a}: ${t}`));
  expect(mal).toEqual([]);
  expect(JSON.stringify(formatos.map(({ oficial, resumen }) => [oficial.confirmado, oficial.propuesto, resumen]))).not.toMatch(TECNICAS);
});

it("la revisión encuentra una palabra técnica si aparece", () => {
  expect(aLaVista('const a = "La hora del servidor"; // servidor\nreturn <p>Guardado en el dispositivo</p>').filter((t) => TECNICAS.test(t))).toHaveLength(2);
});
