import AxeBuilder from "@axe-core/playwright";
import { type APIRequestContext, type Browser, expect, type Page, test } from "@playwright/test";

const probarComo = async (pagina: Page, quien: "alumno" | "docente") => {
  await pagina.goto("/entrar");
  await pagina.getByRole("button", { name: `Probar como ${quien}` }).click();
  await pagina.waitForURL(quien === "docente" ? "**/panel" : "**/alumno");
};

/** Un invitado nuevo, para no chocar con otras pruebas. */
async function invitado(navegador: Browser) {
  const contexto = await navegador.newContext();
  const pagina = await contexto.newPage();
  await probarComo(pagina, "alumno");
  const apodo = await pagina.getByLabel("Tu apodo en el ranking").inputValue();
  return { contexto, pagina, apodo, api: contexto.request };
}

/** Empieza por la API: lo que se prueba aquí es la sala, no la pantalla del examen. */
async function empezar(api: APIRequestContext, simulacro: string) {
  const it = await (await api.post(`/api/simulacros/${simulacro}/empezar`)).json();
  const preguntas = (await (await api.get(`/api/simulacros/${simulacro}/contenido?v=${it.version}&pase=${it.pase}`)).json()) as { id: string }[];
  let sec = Date.now();
  return {
    total: preguntas.length,
    responder: async (desde: number, hasta: number) => {
      const cambios = preguntas.slice(desde, hasta).map((p) => ({ preguntaId: p.id, opcion: 0, marcada: false, tiempoMs: 1000, secuencia: ++sec }));
      expect((await api.put(`/api/intentos/${it.intentoId}/respuestas`, { data: { cambios } })).ok()).toBe(true);
    },
    entregar: async () => expect((await api.post(`/api/intentos/${it.intentoId}/entregar`, { data: { cambios: [] } })).ok()).toBe(true),
  };
}

const enlaceA = async (pagina: Page, titulo: string) => {
  await pagina.goto("/panel/simulacros");
  const href = await pagina.locator("a[href^='/panel/simulacros/']", { hasText: titulo }).first().getAttribute("href");
  return href!.match(/[0-9a-f-]{36}/)![0];
};

const sinFallas = async (pagina: Page) => {
  const r = await new AxeBuilder({ page: pagina }).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};

test("la sala muestra el avance de un alumno sin recargar", async ({ page, browser }) => {
  await probarComo(page, "docente");
  const id = await enlaceA(page, "Práctica corta de Medicina");
  await page.goto(`/panel/simulacros/${id}`);
  await expect(page.getByText("En vivo, con la hora del servidor")).toBeVisible();
  const marca = await page.evaluate(() => { (window as unknown as { intacta: boolean }).intacta = true; return true; });
  expect(marca).toBe(true);

  const a = await invitado(browser);
  const examen = await empezar(a.api, id);
  await page.getByLabel("Buscar por nombre").fill(a.apodo);
  const fila = page.getByRole("listitem").filter({ hasText: a.apodo });
  await expect(fila).toContainText(`Rindiendo, 0 de ${examen.total} respondidas`);

  await examen.responder(0, 3);
  await expect(fila).toContainText(`Rindiendo, 3 de ${examen.total} respondidas`);
  await examen.responder(3, 10);
  await expect(fila).toContainText(`Rindiendo, 10 de ${examen.total} respondidas`);

  await examen.entregar();
  await expect(fila).toContainText("Entregó, 10 de");
  expect(await page.evaluate(() => (window as unknown as { intacta?: boolean }).intacta)).toBe(true);
  await a.contexto.close();
});

test("si se corta la conexión, la sala lo avisa y se pone al día al volver", async ({ page, browser }) => {
  await probarComo(page, "docente");
  const id = await enlaceA(page, "Práctica corta de Ciencias Económicas");
  const canal = `**/api/simulacros/${id}/sala`;
  await page.clock.install();
  await page.goto(`/panel/simulacros/${id}`);
  await expect(page.getByText("En vivo, con la hora del servidor")).toBeVisible();
  const a = await invitado(browser);
  const examen = await empezar(a.api, id);
  const fila = page.getByRole("listitem").filter({ hasText: a.apodo });
  await page.getByLabel("Buscar por nombre").fill(a.apodo);
  await expect(fila).toContainText("Rindiendo, 0 de");

  const vivo = page.getByText("En vivo, con la hora del servidor");
  const cortado = page.getByText("Se cortó la conexión");

  // El equipo se queda sin red.
  await page.context().setOffline(true);
  await expect(cortado).toBeVisible();
  await examen.responder(0, 4);
  await page.context().setOffline(false);
  await expect(vivo).toBeVisible();
  await expect(fila).toContainText("4 de");

  // Hay red, pero el servidor deja de hablar.
  await page.route(canal, (r) => r.abort());
  await page.clock.runFor(23_000);
  await expect(cortado).toBeVisible();
  await examen.responder(4, 9);
  await page.unroute(canal);
  await page.clock.runFor(4000);
  await expect(vivo).toBeVisible();
  await expect(fila).toContainText("9 de");

  // La sesión termina mientras mira.
  await page.context().clearCookies();
  await page.clock.runFor(23_000);
  await expect(page.getByText("Tu sesión terminó")).toBeVisible();
  await a.contexto.close();
});

test("un alumno no puede mirar la sala ni bajar informes", async ({ browser, page }) => {
  await probarComo(page, "docente");
  const id = await enlaceA(page, "Práctica corta de Medicina");
  await page.goto("/panel/alumnos");
  const ficha = (await page.locator("a[href^='/panel/alumnos/']").first().getAttribute("href"))!.split("/").pop();
  const a = await invitado(browser);
  expect((await a.api.get(`/api/simulacros/${id}/sala`)).status()).toBe(403);
  expect((await a.api.get(`/api/alumnos/${ficha}/informe`)).status()).toBe(403);
  await a.pagina.goto(`/panel/simulacros/${id}`);
  await expect(a.pagina).toHaveURL(/\/alumno$/);
  const nadie = await browser.newContext();
  expect((await nadie.request.get(`/api/simulacros/${id}/sala`)).status()).toBe(401);
  await Promise.all([a.contexto.close(), nadie.close()]);
});

test("el análisis encuentra las dos preguntas malas de los datos de ejemplo", async ({ page }) => {
  await probarComo(page, "docente");
  const id = await enlaceA(page, "Primer simulacro de Tecnología");
  await page.goto(`/panel/simulacros/${id}/analisis`);
  const primera = page.getByRole("article").first();
  await expect(primera).toContainText("Revisar la clave");
  await primera.getByText("Qué marcaron").click();
  await expect(primera.getByText("(correcta)")).toBeVisible();
  await sinFallas(page);
  await page.getByRole("link", { name: "Resultados", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Notas", exact: true })).toBeVisible();
  await sinFallas(page);
});

test("alta de un alumno, ficha e informe en PDF", async ({ page, browser }, info) => {
  const usuario = `prueba-${info.project.name}-${Date.now().toString(36)}`.slice(0, 30);
  await probarComo(page, "docente");
  await page.goto("/panel/alumnos");
  await page.getByText("Agregar un alumno").click();
  await page.getByLabel("Nombre completo").fill("Ñusta Prueba Automática");
  await page.getByLabel("Usuario", { exact: true }).fill(usuario);
  await page.getByRole("button", { name: "Generar una" }).click();
  const clave = await page.getByLabel("Clave", { exact: true }).inputValue();
  expect(clave).toHaveLength(10);
  await page.getByRole("button", { name: "Agregar alumno" }).click();
  await expect(page.getByRole("status").filter({ hasText: "ya puede entrar" })).toBeVisible();
  await sinFallas(page);

  const otro = await browser.newContext();
  const suya = await otro.newPage();
  await suya.goto("/entrar");
  await suya.getByLabel("Usuario").fill(usuario);
  await suya.getByLabel("Clave").fill(clave);
  await suya.getByRole("button", { name: "Entrar", exact: true }).click();
  await suya.waitForURL("**/alumno");
  await otro.close();

  await page.getByLabel(/Buscar por nombre/).fill("");
  const conNotas = page.locator("li a", { hasText: "3 simulacros" }).first();
  await conNotas.click();
  await expect(page.getByRole("heading", { name: "Temas para reforzar" })).toBeVisible();
  await sinFallas(page);
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Descargar informe en PDF" }).click()]);
  expect(descarga.suggestedFilename()).toMatch(/^Informe de .+\.pdf$/);
  const partes: Buffer[] = [];
  for await (const b of await descarga.createReadStream()) partes.push(b as Buffer);
  expect(Buffer.concat(partes).subarray(0, 5).toString()).toBe("%PDF-");
});
