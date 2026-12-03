# ==============================================================================
# Jadhav Architects — Multi-Stage Production & Staging Container
# TanStack Start app with the Brick CMS API (@brickkit/effect) mounted in-process
# ==============================================================================

# STAGE 1: Builder
FROM oven/bun:1.4 AS builder
WORKDIR /app

# Copy dependency manifests
COPY package.json bun.lock tsconfig.json .oxlintrc.json vite.config.ts ./
RUN bun install --frozen-lockfile

# Copy source code and build (also regenerates the Brick client contract)
COPY . .
RUN bun run build

# STAGE 2: Runner
FROM oven/bun:1.4-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# The Nitro output is self-contained: server bundle, traced dependencies and public assets
COPY --from=builder /app/.output ./.output

EXPOSE 3000

CMD ["bun", ".output/server/index.mjs"]
