FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc tsconfig.json ./
RUN npm ci
COPY src ./src
COPY scripts ./scripts
COPY tests ./tests
COPY benchmarks ./benchmarks
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV SENTINEL_DB=/app/data/sentinel.sqlite
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./package.json
RUN mkdir -p /app/data /app/models /app/outputs /app/work && chown -R node:node /app
USER node
# MCP uses stdin/stdout. There is intentionally no exposed HTTP port.
ENTRYPOINT ["node", "dist/src/mcp/server.js"]
