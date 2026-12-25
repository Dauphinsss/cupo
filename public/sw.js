// Permite recargar la página del examen sin internet. Las respuestas viven en IndexedDB, no aquí.
const COPIA = "cupo-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== COPIA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("message", (e) => {
  if (e.data?.guardar) e.waitUntil(caches.open(COPIA).then((c) => Promise.allSettled(e.data.guardar.map((u) => c.match(u).then((ya) => ya && !u.includes("/rendir/") ? null : c.add(u))))));
  if (e.data === "vaciar") e.waitUntil(caches.delete(COPIA));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.pathname.startsWith("/_next/static/") || u.pathname.startsWith("/api/imagenes/")) {
    e.respondWith(caches.match(e.request).then((c) => c ?? fetch(e.request)));
  } else if (e.request.mode === "navigate" && u.pathname.startsWith("/rendir/")) {
    e.respondWith(fetch(e.request).catch(async () => (await caches.match(u.pathname, { ignoreVary: true })) ?? Response.error()));
  }
});
