const svg = (w: number, h: number, c: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="#1b2422" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" font-family="Arial, sans-serif"><rect width="${w}" height="${h}" fill="#fff" stroke="none"/>${c}</svg>`;
const t = (x: number, y: number, s: string, a = "middle") => `<text x="${x}" y="${y}" font-size="18" text-anchor="${a}" fill="#1b2422" stroke="none">${s}</text>`;

export const triangulo = svg(340, 220, `<path d="M50 180H290L50 30Z" fill="#dcf2e1"/><path d="M50 160h20v20"/>${t(170, 206, "12 cm")}${t(14, 110, "9 cm", "start")}${t(186, 92, "?")}`);

export const velocidadTiempo = svg(
  400, 250,
  `<path d="M60 200L156 80H300V200Z" fill="#dcf2e1" stroke="none"/><path d="M60 20V200H380"/><path d="M60 200L156 80H300" stroke="#0b7a55" stroke-width="5"/><path d="M156 80V200M300 80V200M60 80H156" stroke-dasharray="4 8" stroke-width="2"/>${t(48, 86, "8", "end")}${t(156, 224, "4")}${t(300, 224, "10")}${t(48, 206, "0", "end")}${t(76, 28, "v (m/s)", "start")}${t(366, 224, "t (s)")}`,
);

const r = (x: number, y: number) => `<rect x="${x}" y="${y - 13}" width="70" height="26" fill="#ffc531"/>`;
export const paralelo = svg(380, 200, `<path d="M30 100H100M100 50V150M100 50H280M100 150H280M280 50V150M280 100H350"/>${r(155, 50)}${r(155, 150)}${t(190, 28, "6 Ω")}${t(190, 190, "3 Ω")}<circle cx="30" cy="100" r="5" fill="#1b2422"/><circle cx="350" cy="100" r="5" fill="#1b2422"/>`);

export const palancaHidraulica = svg(380, 210, `<path d="M50 60V170H330V60H230V130H90V60Z" fill="#dcf2e1"/><path d="M50 80H90M230 80H330" stroke-width="8"/><path d="M70 20V64M62 54L70 66L78 54"/>${t(92, 34, "50 N", "start")}${t(70, 196, "10 cm²")}${t(280, 196, "200 cm²")}${t(280, 60, "?")}`);

const eslabon = (x: number, s: string) => `<rect x="${x}" y="50" width="104" height="48" rx="12" fill="#dcf2e1"/>${t(x + 52, 80, s)}`;
export const cadena = svg(580, 150, `${eslabon(14, "Pasto")}${eslabon(162, "Chapulín")}${eslabon(310, "Rana")}${eslabon(458, "Culebra")}<path d="M124 74h28M144 66l9 8l-9 8M272 74h28M292 66l9 8l-9 8M420 74h28M440 66l9 8l-9 8"/>`);
