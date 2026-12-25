/** Trazo grueso y círculos, para que combinen con la hoja de respuestas. */
const FORMAS = {
  inicio: <path d="M4 11.5 12 4l8 7.5V20h-5.5v-5h-5v5H4z" />,
  simulacros: <><rect x="4" y="3.5" width="16" height="17" rx="3" /><circle cx="8.6" cy="9" r="1.4" fill="currentColor" /><circle cx="8.6" cy="15" r="1.4" /><path d="M12.5 9H16M12.5 15H16" /></>,
  preguntas: <><circle cx="12" cy="12" r="8.6" /><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.6" /><circle cx="12" cy="16.4" r="0.7" fill="currentColor" /></>,
  alumnos: <><circle cx="9" cy="8.4" r="3.6" /><path d="M2.8 19.5c.4-3.5 3-5.5 6.2-5.5s5.8 2 6.2 5.5M15.8 5.2a3.6 3.6 0 0 1 0 6.4M18 14.6c1.9.8 3 2.5 3.2 4.9" /></>,
  ajustes: <><path d="M4 7h7M17 7h3M4 17h3M13 17h7" /><circle cx="14" cy="7" r="2.7" /><circle cx="10" cy="17" r="2.7" /></>,
  repaso: <><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4" /><path d="M19.8 3.5v4.3h-4.3" /></>,
  salir: <path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" />,
} as const;
export type Icono = keyof typeof FORMAS;
export const Icono = ({ de }: { de: Icono }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{FORMAS[de]}</svg>
);
