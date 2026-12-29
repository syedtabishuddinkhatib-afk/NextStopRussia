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

# Assemble clean minimal runtime tree in a single directory (zero duplicated layers)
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
  && cp -a /app/prisma/migrations-postgresql /app/runtime-root/prisma/migrations \
  && cp -a /app/dist-seed/. /app/runtime-root/prisma/ \
  && node -e ' \
       const fs = require("fs"), path = require("path"); \
       const srcNm = "/app/node_modules", dstNm = "/app/runtime-root/node_modules"; \
       const seen = new Set(); \
       function walk(pkg) { \
         if (seen.has(pkg)) return; \
         const pj = path.join(srcNm, pkg, "package.json"); \
         if (!fs.existsSync(pj)) return; \
         seen.add(pkg); \
         const d = JSON.parse(fs.readFileSync(pj, "utf8")); \
         for (const dep of Object.keys(d.dependencies || {})) walk(dep); \
       } \
       walk("prisma"); \
       walk("sharp"); \
       seen.add(".prisma"); \
       seen.add("@prisma/client"); \
       seen.add("@img"); \
       seen.add("detect-libc"); \
       for (const pkg of seen) { \
         const s = path.join(srcNm, pkg), t = path.join(dstNm, pkg); \
         if (!fs.existsSync(s)) continue; \
         fs.mkdirSync(path.dirname(t), { recursive: true }); \
         fs.cpSync(s, t, { recursive: true, dereference: false, force: true }); \
       } \
       console.log("Copied runtime packages:", seen.size); \
     ' \
  && rm -rf /app/runtime-root/node_modules/@prisma/engines/node_modules \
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

# Start standalone Next.js server directly — NO automatic schema mutations on container start.
# Production migrations run via the controlled one-shot `migrate` service (`prisma migrate deploy`).
CMD ["node", "server.js"]
