# Multi-stage build: Bun installs, builds and compiles; the runtime image holds one executable and runs it as a non-root user.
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
RUN bun run build && bun run compile /app/nextcontext

# 3. Runtime: glibc and the executable, without a shell or a package manager.
# The executable unpacks itself into /tmp when it starts; with a read-only root, mount a tmpfs there.
FROM gcr.io/distroless/cc-debian13:nonroot AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
COPY --from=builder /app/nextcontext /nextcontext
EXPOSE 3000
CMD ["/nextcontext"]
