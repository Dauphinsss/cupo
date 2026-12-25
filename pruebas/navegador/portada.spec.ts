import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const reloj = /^\d\d:\d\d:\d\d$/;

test("la demostración avanza sin tocar nada, y se puede pausar", async ({ page }) => {
  await page.goto("/");
  const hoja = page.getByRole("img", { name: /un simulacro que se responde solo/ });
  await expect(hoja.getByText("Pregunta 12 de 80")).toBeVisible();
  await expect(hoja.getByText("Pregunta 13 de 80")).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Pausar el movimiento" }).click();
  const quieto = await hoja.getByText(reloj).innerText();
  await page.waitForTimeout(2300);
  expect(await hoja.getByText(reloj).innerText()).toBe(quieto);
});

test("con movimiento reducido la portada queda quieta", async ({ browser }) => {
  const c = await browser.newContext({ reducedMotion: "reduce" });
  const page = await c.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Reanudar el movimiento" })).toBeVisible();
  await page.waitForTimeout(3500);
  await expect(page.getByText("Pregunta 12 de 80")).toBeVisible();
  await c.close();
});

test("en celular el dedo recorre toda la portada sin trabarse", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Solo celular.");
  await page.goto("/");
  const cdp = await page.context().newCDPSession(page);
  const { width, height } = page.viewportSize()!;
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  let y = 0;
  for (let i = 0; i < 40 && y < total - 5; i++) {
    // Toque por toque: el gesto sintético de Chrome no mueve ni una página vacía.
    const x = width / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: height * 0.8 }] });
    for (let k = 1; k <= 12; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: height * (0.8 - k * 0.055) }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(250);
    const ahora = await page.evaluate(() => scrollY);
    expect(ahora, `el dedo se trabó en ${y} de ${total}`).toBeGreaterThan(y);
    y = ahora;
  }
  expect(y).toBeGreaterThanOrEqual(total - 5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("la portada y el ingreso son accesibles, y los botones abren la aplicación", async ({ page }) => {
  await page.goto("/");
  const etiquetas = ["wcag2a", "wcag2aa", "wcag21aa"];
  expect((await new AxeBuilder({ page }).withTags(etiquetas).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Ver el panel del instituto" }).click();
  await expect(page).toHaveURL(/\/panel$/);
  await page.getByRole("button", { name: "Salir" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  expect((await new AxeBuilder({ page }).withTags(etiquetas).analyze()).violations).toEqual([]);
});

test("una clave equivocada no entra y lo explica", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Usuario").fill("nadie");
  await page.getByLabel("Clave").fill("equivocada");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "no coinciden" })).toBeVisible();
});
