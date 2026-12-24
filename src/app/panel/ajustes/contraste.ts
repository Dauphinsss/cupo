import { textoSobre } from "@/dominio/formato";

/** El mínimo de WCAG AA para texto. */
export const MINIMO = 4.5;
const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contraste(color: string) {
  const [a, b] = [luz(color), luz(textoSobre(color))].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}
