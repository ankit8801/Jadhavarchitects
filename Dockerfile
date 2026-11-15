# ==============================================================================
# Jadhav Architects — Multi-Stage Production & Staging Container
# Built for Bun + Brick-TS API + Built Static Frontend
# ==============================================================================

# STAGE 1: Builder
FROM oven/bun:1.4 AS builder
WORKDIR /app

# Copy dependency manifests
COPY package.json bun.lock tsconfig.json .oxlintrc.json vite.config.js ./
RUN bun install --frozen-lockfile

# Copy source code and build client contract + frontend
COPY . .
RUN bun run api:client
RUN bun run build

# STAGE 2: Runner
FROM oven/bun:1.4-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=4000

# Copy runtime assets and built artifacts
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lock ./bun.lock
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/lib ./src/lib
COPY --from=builder /app/dist ./dist

EXPOSE 4000

CMD ["bun", "server/main.ts"]
