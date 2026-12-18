FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY apps/cron/package.json apps/cron/

RUN pnpm install --filter @ielts/cron... --frozen-lockfile || pnpm install --filter @ielts/cron...

COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/cron apps/cron

RUN pnpm --filter @ielts/shared build && pnpm --filter @ielts/db build && pnpm --filter @ielts/cron build

ENV NODE_ENV=production
CMD ["node", "apps/cron/dist/index.js", "pool-fill"]
