# Multi-stage build: Bun installs and builds, the runtime image runs the standalone server as a non-root user.
ARG BUN_VERSION=1.5-slim
FROM oven/bun:${BUN_VERSION} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1. Dependencies (cached while package.json and bun.lock are unchanged)
FROM base AS dependencies
COPY package.json bun.lock bunfig.toml ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# 2. Build. SITE_URL is baked into canonical URLs, sitemap and llms.txt at build time.
FROM base AS builder
ARG SITE_URL
ENV SITE_URL=${SITE_URL} NODE_ENV=production
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN test -n "$SITE_URL" || (echo "Build arg SITE_URL is required" && exit 1)
RUN bun run build

# 3. Runtime: only the standalone output, static assets and public files
FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=builder --chown=bun:bun /app/.next/standalone ./
COPY --from=builder --chown=bun:bun /app/.next/static ./.next/static
COPY --from=builder --chown=bun:bun /app/public ./public
USER bun
EXPOSE 3000
CMD ["bun", "server.js"]
