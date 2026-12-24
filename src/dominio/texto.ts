import katex from "katex";

const escapar = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Convierte texto con fórmulas entre signos $ en HTML. Lo que no es fórmula se escapa. */
export function aHtml(texto: string): string {
  return texto
    .split(/(?<!\\)\$/)
    .map((p, i) => (i % 2 ? katex.renderToString(p, { throwOnError: false, strict: "ignore", trust: false }) : escapar(p.replace(/\\\$/g, "$")).replace(/\n/g, "<br>")))
    .join("");
}
