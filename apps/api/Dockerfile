FROM node:20-slim AS builder

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/config/package.json ./packages/config/
COPY packages/readiness-engine/package.json ./packages/readiness-engine/
COPY apps/api/package.json ./apps/api/

RUN npm ci --workspaces --include-workspace-root

# Copy sources
COPY packages/shared-types ./packages/shared-types
COPY packages/config ./packages/config
COPY packages/readiness-engine ./packages/readiness-engine
COPY apps/api ./apps/api

RUN npx prisma generate
RUN npm --workspace=@internship-os/shared-types run build \
 && npm --workspace=@internship-os/config run build \
 && npm --workspace=@internship-os/readiness-engine run build \
 && npm --workspace=@internship-os/api run build

FROM node:20-slim AS runner

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/packages/shared-types/package.json ./packages/shared-types/
COPY --from=builder /app/packages/shared-types/dist ./packages/shared-types/dist
COPY --from=builder /app/packages/config/package.json ./packages/config/
COPY --from=builder /app/packages/config/dist ./packages/config/dist
COPY --from=builder /app/packages/readiness-engine/package.json ./packages/readiness-engine/
COPY --from=builder /app/packages/readiness-engine/dist ./packages/readiness-engine/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist

EXPOSE 4000

CMD ["sh", "-c", "npx prisma migrate deploy && node apps/api/dist/server.js"]
