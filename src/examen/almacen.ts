import { type IDBPDatabase, openDB } from "idb";
import type { Almacen, Guardada } from "./motor";

/** Guarda el examen en el dispositivo. Si el navegador no deja (modo privado), sigue en memoria. */
export function almacenLocal(): Almacen {
  const memoria = new Map<string, Guardada>();
  let base: Promise<IDBPDatabase | null> | undefined;
  const abrir = () => (base ??= openDB("cupo", 1, { upgrade: (d) => void d.createObjectStore("examenes") }).catch(() => null));
  return {
    leer: async (id) => (await abrir())?.get("examenes", id) ?? memoria.get(id),
    escribir: async (id, g) => { memoria.set(id, g); await (await abrir())?.put("examenes", g, id); },
    borrar: async (id) => { memoria.delete(id); await (await abrir())?.delete("examenes", id); },
  };
}
