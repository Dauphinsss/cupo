export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { barrer } = await import("./servidor/intentos");
  const global_ = globalThis as unknown as { barrido?: NodeJS.Timeout };
  clearInterval(global_.barrido);
  global_.barrido = setInterval(() => barrer().catch((e) => console.error("No se pudo barrer:", e.message)), 30_000);
  global_.barrido.unref();
}
