import type { NextConfig } from "next";

const cabeceras = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const config: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  poweredByHeader: false,
  // Para la imagen de Docker deja en .next/standalone solo lo necesario. Fuera de ella se usa `next start`.
  output: process.env.CUPO_IMAGEN ? "standalone" : undefined,
  serverExternalPackages: ["pdfkit"],
  // El informe en PDF abre estos archivos por su ruta, y el rastreo automático no los encuentra.
  outputFileTracingIncludes: {
    "/api/**": ["./node_modules/pdfkit/js/**/*", "./node_modules/@fontsource/outfit/files/outfit-latin-*-normal.woff", "./node_modules/@fontsource/special-gothic/files/special-gothic-latin-*-normal.woff"],
  },
  outputFileTracingExcludes: { "/**": ["./material/**/*", "./pruebas/**/*", "./docs/**/*", "./carga/**/*"] },
  headers: async () => [
    // Las imágenes del banco llevan su propia política, más estricta.
    { source: "/((?!api/imagenes/).*)", headers: cabeceras },
    { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
  ],
};

export default config;
