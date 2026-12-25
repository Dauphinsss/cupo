import { defineConfig, devices } from "@playwright/test";

/**
 * Sin BASE_URL levanta la versión de producción en un puerto propio (antes hay que correr `npm run build`).
 * Con BASE_URL prueba contra un servidor que ya está andando.
 */
const PUERTO = 3311;
const externa = process.env.BASE_URL;
const channel = process.env.CI ? undefined : "chrome";

export default defineConfig({
  testDir: "pruebas/navegador",
  outputDir: "test-results",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: { baseURL: externa ?? `http://localhost:${PUERTO}`, locale: "es-BO", timezoneId: "America/La_Paz", trace: "retain-on-failure" },
  projects: [
    { name: "computadora", use: { ...devices["Desktop Chrome"], channel, viewport: { width: 1440, height: 900 } } },
    { name: "celular", use: { ...devices["Pixel 7"], channel } },
  ],
  webServer: externa ? undefined : { command: `npm run start -- --port ${PUERTO}`, url: `http://localhost:${PUERTO}/api/salud`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
