# Trajectory — single-stage-friendly multi-stage build.
# Produces a self-contained Next.js standalone server with a writable data dir.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
# better-sqlite3 ships prebuilds for node 22; python3/make/g++ cover the fallback.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV TRAJECTORY_DATA_DIR=/data

RUN useradd -m -u 1001 trajectory && mkdir -p /data && chown -R trajectory:trajectory /data

COPY --from=builder /app/public ./public
COPY --from=builder --chown=trajectory:trajectory /app/.next/standalone ./
COPY --from=builder --chown=trajectory:trajectory /app/.next/static ./.next/static

USER trajectory
EXPOSE 3000
VOLUME ["/data"]

CMD ["node", "server.js"]
