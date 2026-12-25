import type { Page } from "@playwright/test";

/**
 * Desliza hacia arriba con un toque real, evento por evento, y devuelve dónde quedó la página.
 * El gesto sintético de Chrome no sirve para esto: no mueve ni una página vacía.
 */
export async function deslizar(page: Page, desde: { x: number; y: number }, distancia: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [desde] });
  for (let k = 1; k <= 12; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: desde.x, y: desde.y - (distancia * k) / 12 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(250);
  await cdp.detach();
  return page.evaluate(() => scrollY);
}

/** Desliza en horizontal desde el centro del enunciado. */
export async function deLado(page: Page, distancia: number) {
  const { width, height } = page.viewportSize()!;
  const x = width / 2 - distancia / 2, y = height * 0.3;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  for (let k = 1; k <= 10; k++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (distancia * k) / 10, y }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
