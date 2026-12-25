import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const marca = Date.now().toString(36);

async function entrar(page: Page) {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Probar como docente" }).click();
  await page.waitForURL("**/panel");
}
async function accesible(page: Page, donde: string) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`), donde).toEqual([]);
}

test.describe("panel del docente", () => {
  test.beforeEach(({ page }) => entrar(page));

  test("escribe una pregunta con fórmula, la edita y la borra", async ({ page }) => {
    await page.goto("/panel/preguntas/nueva");
    await page.getByRole("combobox", { name: "Tema" }).selectOption({ label: "Álgebra" });
    await page.getByLabel("Enunciado").fill(`Prueba ${marca}: si $x^2 = 9$ y $x > 0$, ¿cuánto vale $x$?`);
    await expect(page.locator('[data-vista="enunciado"] .katex')).toHaveCount(3);
    for (const [l, v] of [["A", "9"], ["B", "3"], ["C", "81"]]) await page.getByLabel(`Opción ${l}`, { exact: true }).fill(v!);
    await page.getByRole("button", { name: "Quitar la opción D" }).click();
    await page.getByLabel("La B es la correcta").check();
    await page.getByLabel("Explicación").fill("Hay un signo sin cerrar: $x = 3");
    await page.getByRole("button", { name: "Guardar pregunta" }).click();
    await expect(page.locator("form [role=alert]")).toHaveText("En la explicación hay un signo $ sin cerrar.");
    await page.getByLabel("Explicación").fill("La raíz positiva de 9 es $3$.");
    await page.getByRole("button", { name: "Guardar pregunta" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Pregunta P-\d{4}$/);
    await expect(page.getByLabel("La B es la correcta")).toBeChecked();

    // Un texto con nombre de imagen no pasa: se mira el contenido.
    const imagen = page.locator('input[type="file"]');
    await imagen.setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") });
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.locator("form [role=alert]")).toHaveText("Ese archivo no es una imagen. Prueba con una foto JPG o PNG.");
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    await imagen.setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
    await page.reload();
    await expect(page.getByAltText("Imagen de la pregunta")).toHaveJSProperty("naturalWidth", 1);

    await page.goto(`/panel/preguntas?q=${marca}`);
    await expect(page.getByText("1 pregunta", { exact: true })).toBeVisible();
    await page.getByRole("link", { name: new RegExp(marca) }).click();
    await page.getByRole("button", { name: "Borrar" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Borrar" }).click();
    await page.waitForURL("**/panel/preguntas");
    await page.goto(`/panel/preguntas?q=${marca}`);
    await expect(page.getByText("Ninguna pregunta coincide.")).toBeVisible();
  });

  test("importa un CSV: guarda la fila buena y explica la mala", async ({ page }) => {
    await page.goto("/panel/importar");
    const csv = [
      "codigo;materia;tema;enunciado;opcion_a;opcion_b;opcion_c;opcion_d;correcta;explicacion",
      `B-${marca};Física;Tema ${marca};Importada ${marca}: ¿cuánto es $2^3$?;6;8;9;5;B;Es $2 \\cdot 2 \\cdot 2$.`,
      `M-${marca};Física;Dinámica;Mala ${marca};1;1;2;3;F;Nada.`,
    ].join("\r\n");
    await page.locator('input[type="file"]').setInputFiles({ name: "preguntas.csv", mimeType: "text/csv", buffer: Buffer.from(csv, "latin1") });
    await expect(page.getByRole("heading", { name: "1 fila lista, 1 con errores" })).toBeVisible();
    await expect(page.getByText(`Se creará el tema Física: Tema ${marca}.`)).toBeVisible();
    await expect(page.getByText("Hay dos opciones iguales.")).toBeVisible();
    await expect(page.getByText("La correcta debe ser una letra de la A a la E, y dice «F».")).toBeVisible();
    await accesible(page, "vista previa");
    await page.getByRole("button", { name: "Importar 1 pregunta" }).click();
    await expect(page.getByText("Se guardó 1 pregunta en el banco. Quedó 1 fila sin importar.")).toBeVisible();

    await page.goto(`/panel/preguntas?q=${marca}`);
    await expect(page.getByRole("link", { name: new RegExp(`B-${marca}`) })).toBeVisible();
    await expect(page.getByText(`Mala ${marca}`)).toHaveCount(0);
    // Archivar la saca de los exámenes nuevos sin borrarla.
    await page.getByRole("link", { name: new RegExp(`B-${marca}`) }).click();
    await page.getByRole("button", { name: "Archivar" }).click();
    await expect(page.getByRole("button", { name: "Volver a usar" })).toBeVisible();
  });

  test("la plantilla de Excel se puede importar tal como se descarga", async ({ page }) => {
    const r = await page.request.get("/api/plantilla");
    expect(r.headers()["content-disposition"]).toContain("plantilla-preguntas-cupo.xlsx");
    await page.goto("/panel/importar");
    await page.locator('input[type="file"]').setInputFiles({ name: "plantilla.xlsx", mimeType: "application/octet-stream", buffer: await r.body() });
    await expect(page.getByRole("heading", { name: "2 filas listas" })).toBeVisible();
  });

  test("arma un simulacro, y avisa si no alcanzan las preguntas", async ({ page }) => {
    await page.goto("/panel/simulacros/nuevo");
    await page.getByLabel("Título").fill(`Simulacro ${marca}`);
    await page.getByRole("combobox", { name: "Facultad" }).selectOption({ label: "Medicina" });
    await expect(page.getByLabel("Minutos")).toHaveValue("120");
    await expect(page.getByText("El examen tendrá 100 preguntas.")).toBeVisible();
    await page.getByLabel(/^Ecología/).fill("150");
    await page.getByRole("button", { name: "Crear simulacro" }).click();
    await expect(page.locator("form [role=alert]")).toHaveText(/^No alcanzan las preguntas\. Biología, Ecología: faltan \d+\.$/);
    await page.getByLabel(/^Ecología/).fill("2");
    await page.getByRole("button", { name: "Crear simulacro" }).click();
    await page.waitForURL(/\/panel\/simulacros\/[0-9a-f-]{36}$/);
    await page.goto("/panel/simulacros");
    const fila = page.getByRole("link", { name: new RegExp(`Simulacro ${marca}`) });
    await expect(fila).toContainText("102 preguntas en 120 minutos");
    await expect(fila).toContainText("Próximo");
    await expect(fila).toContainText("08:00");
  });

  test("cambia el formato de una facultad", async ({ page }) => {
    await page.goto("/panel/facultades/nueva");
    await page.getByLabel("Facultad").fill(`Facultad ${marca}`);
    await page.getByLabel("Resta por incorrecta").fill("0.5");
    await page.getByRole("button", { name: "Guardar formato" }).click();
    await expect(page.locator("form [role=alert]")).toHaveText("Pide al menos una pregunta de algún tema.");
    await page.getByLabel(/^Álgebra/).fill("3");
    await page.getByRole("button", { name: "Guardar formato" }).click();
    await page.waitForURL("**/panel/facultades");
    await expect(page.getByRole("link", { name: new RegExp(`Facultad ${marca}`) })).toContainText("Cada incorrecta resta 0,5.");
  });

  test("ajustes no acepta un color que no se lee", async ({ page }) => {
    await page.goto("/panel/ajustes");
    const antes = await page.getByLabel("Si tienes el código exacto de tu color").inputValue();
    await page.getByLabel("Si tienes el código exacto de tu color").fill("#7f7f7f");
    await expect(page.getByRole("button", { name: "Guardar cambios" })).toBeDisabled();
    await page.getByLabel("Si tienes el código exacto de tu color").fill(antes);
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("Cambios guardados.")).toBeVisible();
  });

  test("las pantallas del panel son accesibles", async ({ page }) => {
    for (const r of ["/panel", "/panel/simulacros", "/panel/preguntas", "/panel/preguntas/nueva", "/panel/importar", "/panel/facultades", "/panel/facultades/nueva", "/panel/simulacros/nuevo", "/panel/ajustes"]) {
      await page.goto(r);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await accesible(page, r);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${r} se desborda`).toBeLessThanOrEqual(0);
    }
  });
});

test("un alumno no entra al panel ni a sus rutas", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("button", { name: "Probar como alumno" }).click();
  await page.waitForURL("**/alumno");
  await page.goto("/panel/preguntas");
  await expect(page).toHaveURL(/\/alumno$/);
  expect((await page.request.get("/api/plantilla")).status()).toBe(403);
  expect((await page.request.post("/panel/importar/archivo?nombre=a.csv&confirmar=1", { data: "a;b" })).status()).toBe(403);
  expect((await page.request.post("/panel/preguntas/imagen", { data: "x" })).status()).toBe(403);
});
