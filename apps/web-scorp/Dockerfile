# syntax=docker/dockerfile:1.4
FROM node:20-bookworm-slim AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web-scorp/package.json apps/web-scorp/
COPY packages/db-scorp/package.json packages/db-scorp/
COPY packages/auth/package.json packages/auth/
COPY packages/site/package.json packages/site/
COPY packages/live-deploy/package.json packages/live-deploy/
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --ignore-scripts

FROM base AS builder
WORKDIR /repo
ARG NEXT_DEPLOYMENT_ID=development
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json turbo.json ./
COPY apps/web-scorp ./apps/web-scorp
COPY packages/db-scorp ./packages/db-scorp
COPY packages/auth ./packages/auth
COPY packages/site ./packages/site
COPY packages/live-deploy ./packages/live-deploy
COPY content/scorp-law ./content/scorp-law
WORKDIR /repo/apps/web-scorp
ENV NEXT_TELEMETRY_DISABLED=1
RUN ln -sfn ../../node_modules node_modules
RUN npx prisma generate --schema=../../packages/db-scorp/prisma/schema.prisma
RUN npm run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3007
ENV HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web-scorp/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web-scorp/.next/static ./apps/web-scorp/.next/static
COPY --from=builder --chown=nextjs:nodejs /repo/apps/web-scorp/public ./apps/web-scorp/public
USER nextjs
EXPOSE 3007
CMD ["node", "apps/web-scorp/server.js"]
