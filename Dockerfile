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

# ── Stage 3: Minimal Prisma CLI layer (for idempotent db push, zero devDeps) ──
FROM base AS prisma-cli
COPY --from=deps /app/node_modules/prisma ./node_modules/prisma
COPY --from=deps /app/node_modules/@prisma ./node_modules/@prisma
# Drop duplicated download cache, generator templates, and duplicate query engine copy
RUN rm -rf /app/node_modules/@prisma/engines/node_modules \
           /app/node_modules/prisma/prisma-client \
           /app/node_modules/prisma/libquery_engine-* \
           /app/node_modules/prisma/query_engine-* \
           /app/node_modules/@prisma/client

# ── Stage 4: Minimal production runtime ───────────────────────────────────────
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

# Copy Next.js standalone server + static assets + public assets
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Remove any residual non-runtime files traced by dynamic UPLOAD_DIR path analysis
RUN rm -rf /app/.env /app/.env.* /app/src /app/deploy /app/AGENTS.md /app/README.md \
           /app/Dockerfile /app/docker-compose.yml /app/Caddyfile /app/eslint.config.mjs \
           /app/next.config.ts /app/tsconfig.json /app/tsconfig.tsbuildinfo \
           /app/prisma/*.db /app/prisma/*.db-journal /app/prisma/*.ts

# Ensure full Sharp native binaries for linux-musl-x64 are present (standalone tracing omits libvips)
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/@img ./node_modules/@img
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/sharp ./node_modules/sharp
COPY --from=deps --chown=nextjs:nodejs /app/node_modules/detect-libc ./node_modules/detect-libc

# Ensure Prisma generated client + PostgreSQL engine + minimal CLI for startup db push
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma/client ./node_modules/@prisma/client
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/prisma ./node_modules/prisma
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/engines ./node_modules/@prisma/engines
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/config ./node_modules/@prisma/config
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/debug ./node_modules/@prisma/debug
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/engines-version ./node_modules/@prisma/engines-version
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/fetch-engine ./node_modules/@prisma/fetch-engine
COPY --from=prisma-cli --chown=nextjs:nodejs /app/node_modules/@prisma/get-platform ./node_modules/@prisma/get-platform

# Copy PostgreSQL Prisma schema + pre-bundled seed scripts (no tsx/src required)
COPY --from=builder --chown=nextjs:nodejs /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder --chown=nextjs:nodejs /app/dist-seed ./prisma

# Runtime persistent storage directories
RUN mkdir -p /app/storage/uploads /app/storage/attachments && chown -R nextjs:nodejs /app/storage

USER nextjs
EXPOSE 3000

# Push schema (idempotent, uses bundled local CLI — zero network download) then exec standalone server
CMD ["sh", "-c", "node ./node_modules/prisma/build/index.js db push --skip-generate && exec node server.js"]
