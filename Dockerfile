# syntax=docker/dockerfile:1

FROM node:26-alpine AS dependencias
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM dependencias AS compilacion
ENV NEXT_TELEMETRY_DISABLED=1 CUPO_IMAGEN=1
COPY . .
RUN npm run build && npm run build:preparar

FROM node:26-alpine AS final
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3300
# La carpeta existe en la imagen con su dueño para que el volumen nazca con los permisos correctos.
RUN mkdir /secretos && chown node:node /secretos
COPY --from=compilacion --chown=node:node /app/.next/standalone ./
COPY --from=compilacion --chown=node:node /app/.next/static ./.next/static
COPY --from=compilacion --chown=node:node /app/public ./public
COPY --from=compilacion --chown=node:node /app/drizzle ./drizzle
COPY --from=compilacion --chown=node:node /app/dist/preparar.mjs ./preparar.mjs
COPY --chown=node:node docker/arranque.mjs ./arranque.mjs
USER node
EXPOSE 3300
HEALTHCHECK --interval=5s --timeout=4s --start-period=30s --retries=12 CMD ["node", "-e", "fetch('http://127.0.0.1:3300/api/salud').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "arranque.mjs"]
