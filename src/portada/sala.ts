/** Recreación de una sala: todo sale de `t`, así que el bucle siempre se ve igual. */
export const ALUMNOS = 1500;
export const DURACION_SALA = 19;
const INICIO = 2.4;
const FIN = 16.5;
const MINUTOS = 180;

const azar = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const alumnos = Array.from({ length: ALUMNOS }, (_, i) => ({
  entra: INICIO + 0.05 + Math.pow(azar(i, 1), 2.2) * 1.5,
  termina: 9.5 + Math.pow(azar(i, 2), 0.6) * 6.6,
  corte: azar(i, 3) < 0.06 ? 4.5 + azar(i, 4) * 6 : -1,
  dura: 0.5 + azar(i, 5) * 1.1,
}));

const dos = (n: number) => String(Math.floor(n)).padStart(2, "0");

export function pintarSala(lienzo: HTMLCanvasElement, t: number) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = lienzo.clientWidth, H = lienzo.clientHeight;
  if (lienzo.width !== Math.round(W * dpr) || lienzo.height !== Math.round(H * dpr)) {
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
  }
  const x = lienzo.getContext("2d")!;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);

  let columnas = Math.ceil(Math.sqrt((ALUMNOS * W) / H));
  while (Math.ceil(ALUMNOS / columnas) * (W / columnas) > H) columnas++;
  const lado = W / columnas;
  const R = lado * 0.38;
  const cuenta = { hora: "", esperando: 0, rindiendo: 0, sinSenal: 0, entregaron: 0 };

  const aros = new Path2D(), avance = new Path2D(), cortados = new Path2D(), listos = new Path2D();
  alumnos.forEach((a, i) => {
    const cx = ((i % columnas) + 0.5) * lado, cy = (Math.floor(i / columnas) + 0.5) * lado;
    const punto = (p: Path2D, r: number) => { p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, 6.2832); };
    if (t < a.entra) {
      cuenta.esperando++;
      punto(aros, R);
    } else if (t >= a.termina) {
      cuenta.entregaron++;
      punto(listos, R + lado * 0.05 * Math.max(0, 1 - (t - a.termina) * 3));
    } else if (a.corte > 0 && t > a.corte && t < a.corte + a.dura) {
      cuenta.sinSenal++;
      punto(cortados, R);
    } else {
      cuenta.rindiendo++;
      punto(aros, R);
      const p = (t - a.entra) / (a.termina - a.entra);
      const golpe = Math.max(0, 1 - (t - a.entra) * 2.4);
      punto(avance, R * Math.max(0.24 + 0.62 * Math.sqrt(p), golpe));
    }
  });
  x.lineWidth = Math.max(1.2, lado * 0.09);
  x.strokeStyle = "#3f8371";
  x.stroke(aros);
  x.fillStyle = "#f3fbf4";
  x.fill(avance);
  x.fillStyle = "#ffc531";
  x.fill(cortados);
  x.fillStyle = "#4fd39a";
  x.fill(listos);

  // Antes de las ocho el reloj va a su ritmo; después, tres horas pasan en segundos.
  const seg = t < INICIO + 1.6 ? 8 * 3600 + (t - INICIO) : 8 * 3600 + 1.6 + Math.min(1, (t - INICIO - 1.6) / (FIN - INICIO - 1.6)) * MINUTOS * 60;
  cuenta.hora = `${dos(seg / 3600)}:${dos((seg / 60) % 60)}:${dos(seg % 60)}`;
  return cuenta;
}
