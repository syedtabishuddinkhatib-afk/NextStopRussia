FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Use PostgreSQL schema for portable production deployments
COPY prisma/schema.postgresql.prisma prisma/schema.prisma
RUN npx prisma generate
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=1024"
RUN npx next build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app ./
RUN mkdir -p /app/storage/uploads /app/storage/attachments && chown -R nextjs:nodejs /app/storage

USER nextjs
EXPOSE 3000

# Push schema (idempotent) then start Next.js server
CMD ["sh", "-c", "npx prisma db push && npm run start"]
