"use client";
import { useEffect, useRef, useState } from "react";
import type { Cambios, EnSala, Foto } from "@/servidor/sala";

export type Enlace = "conectando" | "en-vivo" | "cortado" | "sin-permiso";
/** Más que dos latidos del servidor sin noticias es un corte, aunque el navegador no lo haya notado. */
const SILENCIO_MS = 22_000;

export function useSala(id: string) {
  const alumnos = useRef(new Map<string, EnSala>());
  /** Cuándo se movió cada círculo por última vez, para animarlo. */
  const movidos = useRef(new Map<string, number>());
  const desfase = useRef(0);
  const [estado, setEstado] = useState<{ version: number; total: number; enlace: Enlace }>({ version: 0, total: 0, enlace: "conectando" });

  useEffect(() => {
    let es: EventSource | undefined;
    let vigilante: ReturnType<typeof setTimeout>;
    let reintento: ReturnType<typeof setTimeout>;
    let vivo = true;

    const oido = (ahora: number) => {
      desfase.current = ahora - Date.now();
      clearTimeout(vigilante);
      vigilante = setTimeout(() => { setEstado((e) => ({ ...e, enlace: "cortado" })); abrir(); }, SILENCIO_MS);
    };
    const abrir = () => {
      if (!vivo) return;
      es?.close();
      es = new EventSource(`/api/simulacros/${id}/sala`);
      es.addEventListener("foto", (m) => {
        const f = JSON.parse(m.data) as Foto;
        oido(f.ahora);
        alumnos.current = new Map(f.alumnos.map((a) => [a.id, a]));
        setEstado((e) => ({ version: e.version + 1, total: f.total, enlace: "en-vivo" }));
      });
      es.addEventListener("cambios", (m) => {
        const c = JSON.parse(m.data) as Cambios;
        oido(c.ahora);
        const t = performance.now();
        for (const [idAlumno, est, n] of c.cambios) {
          const a = alumnos.current.get(idAlumno);
          if (!a) continue;
          alumnos.current.set(idAlumno, { ...a, estado: est, n });
          movidos.current.set(idAlumno, t);
        }
        for (const a of c.nuevos) { alumnos.current.set(a.id, a); movidos.current.set(a.id, t); }
        for (const x of c.fuera) alumnos.current.delete(x);
        setEstado((e) => ({ ...e, version: e.version + 1, enlace: "en-vivo" }));
      });
      es.addEventListener("latido", (m) => { oido(JSON.parse(m.data).ahora); setEstado((e) => (e.enlace === "en-vivo" ? e : { ...e, enlace: "en-vivo" })); });
      es.onerror = () => {
        if (!vivo) return;
        // CLOSED: el servidor contestó otra cosa. Se averigua si es la sesión o una caída pasajera.
        if (es?.readyState !== EventSource.CLOSED) return setEstado((e) => ({ ...e, enlace: "cortado" }));
        fetch(`/api/simulacros/${id}/sala`, { method: "GET", headers: { accept: "text/event-stream" } })
          .then(async (r) => { await r.body?.cancel(); return r.status; }, () => 0)
          .then((codigo) => {
            if (!vivo) return;
            if (codigo === 401 || codigo === 403) return setEstado((e) => ({ ...e, enlace: "sin-permiso" }));
            setEstado((e) => ({ ...e, enlace: "cortado" }));
            reintento = setTimeout(abrir, 3000);
          });
      };
    };
    abrir();
    // El navegador puede dejar abierto el canal aunque el equipo se quede sin red: no se espera al silencio.
    const alIrse = () => { es?.close(); clearTimeout(vigilante); setEstado((e) => ({ ...e, enlace: "cortado" })); };
    const alVolver = () => { if (es?.readyState !== EventSource.OPEN) abrir(); };
    addEventListener("offline", alIrse);
    addEventListener("online", alVolver);
    return () => { vivo = false; es?.close(); clearTimeout(vigilante); clearTimeout(reintento); removeEventListener("offline", alIrse); removeEventListener("online", alVolver); };
  }, [id]);

  return { alumnos, movidos, desfase, ...estado };
}
