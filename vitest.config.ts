import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": new URL("./src", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1"), "server-only": new URL("./pruebas/vacio.ts", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1") } },
  test: {
    projects: [
      { extends: true, test: { name: "unidad", include: ["pruebas/unidad/**/*.test.ts"] } },
      { extends: true, test: { name: "integracion", include: ["pruebas/integracion/**/*.test.ts"], globalSetup: "pruebas/integracion/preparar.ts", testTimeout: 20_000, fileParallelism: false } },
    ],
  },
});
