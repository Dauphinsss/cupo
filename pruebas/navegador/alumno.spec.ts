import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { deLado, deslizar } from "./dedo";

/** Recargar sin internet necesita el service worker, que solo se registra en producción. */
const PRODUCCION = !process.env.BASE_URL || process.env.PRODUCCION === "1";

async function sinFallasDeAccesibilidad(page: Page, donde: string) {
  // Las transiciones a medias dan contrastes falsos.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished)));
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 4).join(" | ")}`), donde).toEqual([]);
}

async function entrarComoInvitado(page: Page) {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Probar como alumno" }).click();
  await expect(page).toHaveURL(/\/alumno$/);
}

const estado = (page: Page) => page.getByRole("status").filter({ hasText: /Guardad|Guardando|internet/ });
const opcion = (page: Page, letra: string) => page.getByRole("button", { name: `Opción ${letra}:` });
const siguiente = (page: Page) => page.getByRole("button", { name: "Siguiente" });

async function abrirPractica(page: Page) {
  await page.getByRole("link", { name: "Ciencias y Tecnología", exact: true }).click();
  await page.getByRole("region", { name: "Simulacros de Ciencias y Tecnología" }).getByRole("link", { name: /Completo, 20 preguntas/ }).click();
  await page.getByRole("button", { name: "Empezar" }).click();
  await expect(page.getByRole("heading", { name: /Pregunta 1/ })).toBeVisible();
}

/** Lo que el servidor tiene guardado: al volver a empezar devuelve el intento abierto. */
const enServidor = (page: Page) =>
  page.evaluate(async () => {
    const r = await fetch(`/api/simulacros/${location.pathname.split("/").pop()}/empezar`, { method: "POST" });
    return ((await r.json()).respuestas as { opcion: number | null }[]).filter((x) => x.opcion !== null).length;
  });

test("rinde un simulacro con corte de internet, entrega y ve su resultado", async ({ page, context, isMobile }) => {
  await entrarComoInvitado(page);
  await abrirPractica(page);
  await sinFallasDeAccesibilidad(page, "examen");

  await opcion(page, "A").click();
  await expect(opcion(page, "A")).toHaveAttribute("aria-pressed", "true");
  await expect(estado(page)).toHaveText("Guardado");
  await siguiente(page).click();
  await page.getByRole("button", { name: "Marcar para revisar" }).click();
  await opcion(page, "B").click();
  await expect(estado(page)).toHaveText("Guardado");
  expect(await enServidor(page)).toBe(2);

  await context.setOffline(true);
  await expect(estado(page)).toContainText("Sin internet");
  for (const l of ["C", "D", "A"]) {
    await siguiente(page).click();
    await opcion(page, l).click();
  }
  await expect(estado(page)).toHaveText(/Sin internet, [3-9] por enviar/);

  if (PRODUCCION) {
    await page.reload();
    await expect(page.getByRole("heading", { name: /Pregunta 1/ })).toBeVisible();
    await expect(estado(page)).toHaveText(/Sin internet, [3-9] por enviar/);
  }
  if (isMobile) await expect(page.getByRole("button", { name: /Ver el mapa, 5 de 20/ })).toBeVisible();
  else await expect(page.getByRole("complementary", { name: "Mapa de preguntas" }).getByText("5 de 20 respondidas")).toBeVisible();

  await context.setOffline(false);
  await expect(estado(page)).toHaveText("Guardado", { timeout: 20_000 });
  expect(await enServidor(page)).toBe(5);

  await page.getByRole("button", { name: "Entregar", exact: true }).click();
  const dialogo = page.getByRole("dialog", { name: "¿Entregar el examen?" });
  await expect(dialogo).toContainText("Te quedan 15 preguntas vacías.");
  await expect(dialogo).toContainText("Tienes 1 marcada para revisar.");
  await dialogo.getByRole("button", { name: "Entregar ahora" }).click();

  await expect(page).toHaveURL(/\/resultado\//, { timeout: 20_000 });
  await expect(page.getByText(/^\d+ ?de 20 correctas$/)).toBeVisible();
  await expect(page.getByText("15 en blanco")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ranking" })).toBeVisible();
  await expect(page.getByText("(tú)")).toBeVisible();
  await sinFallasDeAccesibilidad(page, "resultado");

  const explicaciones = page.getByRole("region", { name: "Explicaciones" }).getByRole("article");
  const fallo = await explicaciones.count();
  expect(fallo).toBeGreaterThanOrEqual(15);
  await page.getByRole("button", { name: "Todas (20)" }).click();
  await expect(explicaciones).toHaveCount(20);

  await page.goto("/repaso");
  await expect(page.getByRole("heading", { name: "Por hoy no toca nada" })).toBeVisible();
  await page.getByRole("link", { name: "Practicar ahora" }).click();
  await page.getByRole("region", { name: "Repaso" }).getByRole("listitem").first().getByRole("button").click();
  await expect(page.getByText(/Te la volvemos a preguntar el/)).toBeVisible();
  await sinFallasDeAccesibilidad(page, "repaso");
});

test("si entrega sin internet, el examen se entrega solo al volver", async ({ page, context }) => {
  await entrarComoInvitado(page);
  await abrirPractica(page);
  await opcion(page, "A").click();
  await context.setOffline(true);
  await expect(estado(page)).toContainText("Sin internet");
  await page.getByRole("button", { name: "Entregar", exact: true }).click();
  await page.getByRole("button", { name: "Entregar ahora" }).click();
  await expect(page.getByRole("heading", { name: "Tu examen espera la señal" })).toBeVisible();
  await context.setOffline(false);
  await expect(page).toHaveURL(/\/resultado\//, { timeout: 25_000 });
  await expect(page.getByText("19 en blanco")).toBeVisible();
});

test("se puede rendir solo con el teclado", async ({ page, isMobile }) => {
  test.skip(isMobile, "En celular no hay teclado.");
  await entrarComoInvitado(page);
  await abrirPractica(page);
  await page.keyboard.press("c");
  await expect(opcion(page, "C")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("m");
  await expect(page.getByRole("button", { name: "Pregunta 1, respondida, marcada" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { name: /Pregunta 2/ })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("heading", { name: /Pregunta 1/ })).toBeVisible();
});

test("en celular el dedo desplaza la página del examen y el mapa se abre aparte", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Solo celular.");
  await entrarComoInvitado(page);
  await abrirPractica(page);
  // Una pantalla baja, para que el examen no entre entero y haya algo que deslizar.
  await page.setViewportSize({ width: 390, height: 480 });
  const antes = await page.evaluate(() => ({ puede: document.documentElement.scrollHeight - innerHeight, ancho: document.documentElement.scrollWidth - innerWidth }));
  expect(antes.ancho).toBeLessThanOrEqual(0);
  expect(antes.puede).toBeGreaterThan(60);
  // El dedo empieza sobre una opción, que es donde podría trabarse, y deslizar no debe marcarla.
  const caja = (await opcion(page, "A").boundingBox())!;
  expect(await deslizar(page, { x: caja.x + 60, y: Math.min(caja.y + 20, 400) }, 200)).toBeGreaterThan(40);
  await expect(page.getByText(/^0 de \d+ respondidas$/).first()).toBeAttached();
  await page.getByRole("button", { name: /Ver el mapa/ }).click();
  await page.getByRole("dialog", { name: "Mapa de preguntas" }).getByRole("button", { name: "Pregunta 7, vacía" }).click();
  await expect(page.getByRole("heading", { name: /Pregunta 7/ })).toBeVisible();
});

test("nadie ve el resultado de otro alumno", async ({ page, browser }) => {
  await entrarComoInvitado(page);
  await abrirPractica(page);
  await page.getByRole("button", { name: "Entregar", exact: true }).click();
  await page.getByRole("button", { name: "Entregar ahora" }).click();
  await expect(page).toHaveURL(/\/resultado\//, { timeout: 20_000 });
  const otro = await (await browser.newContext()).newPage();
  await entrarComoInvitado(otro);
  // La página llega por partes y el estado ya salió como 200: lo que importa es que en todo lo recibido no haya nada del otro alumno.
  const r = (await otro.goto(page.url()))!;
  await expect(otro.getByRole("heading", { name: "Esta página quedó en blanco" })).toBeVisible();
  const recibido = await r.text();
  for (const x of ["sobre 100", "Práctica completa", "Pregunta por pregunta", "Ranking"]) expect(recibido).not.toContain(x);
});

test("el inicio cuenta los días para el examen y muestra de dónde sale la fecha", async ({ page }) => {
  await entrarComoInvitado(page);
  await page.getByRole("link", { name: "Medicina", exact: true }).click();
  await expect(page.getByRole("region", { name: "Simulacros de Medicina" })).toContainText("Entran 220, por orden de nota.");
  await page.getByText("Qué entra y cuándo es el examen de Medicina").click();
  const ficha = page.getByRole("region", { name: "Datos de la convocatoria" });
  await expect(ficha).toContainText("100 preguntas en 120 minutos");
  await expect(ficha.getByRole("link", { name: /Lineamientos de la PSA/ })).toHaveAttribute("href", /^https:\/\/med\.umss\.edu\.bo\//);
  await expect(ficha).toContainText("Cupo no tiene relación con la universidad");
  await sinFallasDeAccesibilidad(page, "inicio del alumno");
});

test("en celular, deslizar de lado cambia de pregunta y el menú queda abajo", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Solo celular.");
  await entrarComoInvitado(page);
  const menu = (await page.getByRole("navigation", { name: "Secciones" }).boundingBox())!;
  expect(menu.y + menu.height).toBeGreaterThanOrEqual(page.viewportSize()!.height - 1);
  await abrirPractica(page);
  await deLado(page, -220);
  await expect(page.getByRole("heading", { name: /Pregunta 2/ })).toBeVisible();
  await deLado(page, 220);
  await expect(page.getByRole("heading", { name: /Pregunta 1/ })).toBeVisible();
});
