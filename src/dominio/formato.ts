const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-BO", { timeZone: "America/La_Paz", ...o });
const dia = f({ weekday: "long", day: "numeric", month: "long" });
const corto = f({ day: "numeric", month: "short", year: "numeric" });
const hora = f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const fechaLarga = (d: Date) => `${dia.format(d)}, ${hora.format(d)}`;
export const fechaCorta = (d: Date) => corto.format(d);
export const horaDe = (d: Date) => hora.format(d);
export const numero = (n: number) => n.toLocaleString("es-BO", { maximumFractionDigits: 2 });
export const enMinutos = (ms: number) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ""}`.trim(); };
export const plural = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;

const calendario = new Intl.DateTimeFormat("en-CA", { timeZone: "America/La_Paz" });
/** Días que faltan para una fecha «2027-01-27», contados en Bolivia. Negativo si ya pasó. */
export const diasHasta = (dia: string, ahora = new Date()) => Math.round((Date.parse(dia) - Date.parse(calendario.format(ahora))) / 86_400_000);
export const diaLargo = (d: string) => dia.format(new Date(`${d}T12:00:00-04:00`));

/** Texto blanco u oscuro, el que se lea mejor sobre el color del instituto. */
export function textoSobre(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.066 ? "#ffffff" : "#1b2422";
}
