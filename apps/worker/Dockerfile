FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY pnpm-lock.yaml* ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY apps/worker/package.json apps/worker/

RUN pnpm install --filter @ielts/worker... --frozen-lockfile || pnpm install --filter @ielts/worker...

COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/worker apps/worker

RUN pnpm --filter @ielts/shared build && pnpm --filter @ielts/db build && pnpm --filter @ielts/worker build

ENV NODE_ENV=production
CMD ["node", "apps/worker/dist/index.js"]
