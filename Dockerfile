# MargDarshak — single-stage-friendly multi-stage build.
# Produces a self-contained Next.js standalone server with a writable data dir.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
# No native addons in the tree, so no build toolchain is needed.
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
ENV MARGDARSHAK_DATA_DIR=/data

RUN useradd -m -u 1001 margdarshak && mkdir -p /data && chown -R margdarshak:margdarshak /data

COPY --from=builder /app/public ./public
COPY --from=builder --chown=margdarshak:margdarshak /app/.next/standalone ./
COPY --from=builder --chown=margdarshak:margdarshak /app/.next/static ./.next/static

USER margdarshak
EXPOSE 3000
VOLUME ["/data"]

CMD ["node", "server.js"]
