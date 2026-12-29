FROM node:22-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

# ── Stage 1: Install dependencies ─────────────────────────────────────────────
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ── Stage 2: Build Next.js standalone + Prisma client + bundled seeds ─────────
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Use PostgreSQL schema for portable production deployments
COPY prisma/schema.postgresql.prisma prisma/schema.prisma
RUN npx prisma generate

# Pre-bundle seed scripts to standalone CJS (no tsx/esbuild/typescript/src needed at runtime)
RUN mkdir -p /app/dist-seed \
  && ./node_modules/.bin/esbuild prisma/seed.ts --bundle --platform=node --target=node22 --external:@prisma/client --outfile=/app/dist-seed/seed.cjs \
  && ./node_modules/.bin/esbuild prisma/seed-guides.ts --bundle --platform=node --target=node22 --external:@prisma/client --outfile=/app/dist-seed/seed-guides.cjs \
  && ./node_modules/.bin/esbuild prisma/seed-partners.ts --bundle --platform=node --target=node22 --external:@prisma/client --outfile=/app/dist-seed/seed-partners.cjs \
  && ./node_modules/.bin/esbuild prisma/seed-translations.ts --bundle --platform=node --target=node22 --external:@prisma/client --outfile=/app/dist-seed/seed-translations.cjs

ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=1024"
RUN npx next build

# Assemble clean minimal runtime tree in a single directory so runner has ZERO duplicated layers
RUN mkdir -p /app/runtime-root/prisma /app/runtime-root/storage/uploads /app/runtime-root/storage/attachments \
  && cp -a /app/.next/standalone/. /app/runtime-root/ \
  && cp -a /app/.next/static /app/runtime-root/.next/static \
  && cp -a /app/public /app/runtime-root/public \
  && rm -rf /app/runtime-root/.env /app/runtime-root/.env.* /app/runtime-root/src /app/runtime-root/deploy \
            /app/runtime-root/AGENTS.md /app/runtime-root/README.md /app/runtime-root/Dockerfile \
            /app/runtime-root/docker-compose.yml /app/runtime-root/Caddyfile /app/runtime-root/eslint.config.mjs \
            /app/runtime-root/next.config.ts /app/runtime-root/tsconfig.json /app/runtime-root/tsconfig.tsbuildinfo \
            /app/runtime-root/prisma/*.db /app/runtime-root/prisma/*.db-journal /app/runtime-root/prisma/*.ts \
  && cp -a /app/prisma/schema.prisma /app/runtime-root/prisma/schema.prisma \
  && cp -a /app/dist-seed/. /app/runtime-root/prisma/ \
  && mkdir -p /app/runtime-root/node_modules/@img /app/runtime-root/node_modules/@prisma \
  && cp -a /app/node_modules/@img/. /app/runtime-root/node_modules/@img/ \
  && cp -a /app/node_modules/sharp /app/runtime-root/node_modules/ \
  && cp -a /app/node_modules/detect-libc /app/runtime-root/node_modules/ \
  && cp -a /app/node_modules/.prisma /app/runtime-root/node_modules/ \
  && cp -a /app/node_modules/@prisma/client /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/prisma /app/runtime-root/node_modules/ \
  && cp -a /app/node_modules/@prisma/engines /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/@prisma/config /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/@prisma/debug /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/@prisma/engines-version /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/@prisma/fetch-engine /app/runtime-root/node_modules/@prisma/ \
  && cp -a /app/node_modules/@prisma/get-platform /app/runtime-root/node_modules/@prisma/ \
  && rm -rf /app/runtime-root/node_modules/@prisma/engines/node_modules \
            /app/runtime-root/node_modules/prisma/prisma-client \
            /app/runtime-root/node_modules/prisma/libquery_engine-* \
            /app/runtime-root/node_modules/prisma/query_engine-* \
            /app/runtime-root/node_modules/prisma/README.md \
            /app/runtime-root/node_modules/.prisma/client/*.d.ts \
            /app/runtime-root/node_modules/@prisma/client/runtime/*.map \
            /app/runtime-root/node_modules/next/dist/compiled/@edge-runtime/primitives/*.map

# ── Stage 3: Minimal production runtime (single clean COPY layer!) ────────────
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000
ENV HOME="/tmp"

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/runtime-root ./

USER nextjs
EXPOSE 3000

# Build-time smoke check inside runner as non-root user
RUN node -e "const s = require('sharp'); console.log('sharp ok, libvips:', s.versions.vips);" \
  && node -e "const { PrismaClient } = require('@prisma/client'); console.log('prisma client ok:', typeof PrismaClient);" \
  && node ./node_modules/prisma/build/index.js --version

# Push schema (idempotent, uses bundled local CLI — zero network download) then exec standalone server
CMD ["sh", "-c", "node ./node_modules/prisma/build/index.js db push --skip-generate && exec node server.js"]
