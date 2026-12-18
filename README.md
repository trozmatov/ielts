# IELTS Ustoz — Mobile-First IELTS Academic PWA Platformasi

O'zbek o'quvchilar uchun sun'iy intellekt asosida ishlaydigan, o'z kontentini o'zi yaratuvchi va kalibrlaydigan IELTS Academic tayyorlov platformasi.

## Arxitektura (pnpm monorepo)

- `apps/web` — Vue 3 (`<script setup>`), Vite, Pinia, Vue Router, Tailwind CSS, `vite-plugin-pwa`
- `apps/api` — Fastify + TypeScript REST API, JWT (`httpOnly` cookie) + Google OAuth, Zod, Helmet, CORS, Redis rate limit
- `apps/worker` — BullMQ worker (`content-generation`, `tts-media`, `ai-grading` navbatlari)
- `apps/cron` — Railway Cron vazifalari (`pool-fill`, `calibrate`, `reminders`)
- `packages/shared` — umumiy TypeScript tiplari, Zod sxemalari, IELTS band hisoblash formulalari
- `packages/db` — PostgreSQL + `pgvector` (768 o'lchamli embeddinglar) + Prisma ORM (18 ta jadval)

---

## Lokal ishga tushirish

### 1-variant: Railway PostgreSQL va Redis bilan (Docker shart emas)

1. Railway'da yangi loyiha yarating va **PostgreSQL** (pgvector bilan) hamda **Redis** pluginlarini qo'shing.
2. Loyiha ildizida `.env` yarating:
   ```bash
   cp .env.example .env
   ```
3. Railway'dagi public `DATABASE_URL` va `REDIS_URL` qiymatlarini `.env` ga kiriting.
4. Paketlarni o'rnating va bazani tayyorlang:
   ```bash
   pnpm install
   pnpm db:generate
   pnpm db:migrate
   pnpm db:seed
   ```
5. Servislarni ishga tushiring:
   ```bash
   pnpm dev:api
   pnpm dev:web
   ```

### 2-variant: Docker Compose bilan

```bash
docker compose up -d
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:api
pnpm dev:web
```

> **Izoh:** Agar hozircha PostgreSQL/Redis ulanmagan bo'lsa, faqat frontend UI ni sinash uchun `apps/web/.env.local` ichida `VITE_DEV_DEMO_AUTH=true` qo'yib `pnpm dev:web` ishlatishingiz mumkin.

---

## Railway'ga Deploy qilish (6 ta servis)

1. **PostgreSQL (`postgres`):** Railway PostgreSQL servisini qo'shing (pgvector qo'llab-quvvatlanadigan template/image).
2. **Redis (`redis`):** Railway Redis servisini qo'shing.
3. **API (`api`):**
   - Root directory: `/` (monorepo ildizi)
   - Dockerfile path: `apps/api/Dockerfile`
   - Deploy paytida `prisma migrate deploy` avtomatik ishlaydi.
   - Healthcheck path: `/health`
4. **Worker (`worker`):**
   - Root directory: `/`
   - Dockerfile path: `apps/worker/Dockerfile`
   - Env: `DATABASE_URL`, `REDIS_URL`, `GEMINI_API_KEY`, `S3_*`
5. **Cron (`cron`):**
   - Root directory: `/`
   - Dockerfile path: `apps/cron/Dockerfile`
   - Railway Cron schedule misollari:
     - `0 2 * * *` -> `node apps/cron/dist/index.js pool-fill`
     - `0 3 * * *` -> `node apps/cron/dist/index.js calibrate`
     - `0 9 * * *` -> `node apps/cron/dist/index.js reminders`
6. **Web (`web`):**
   - Root directory: `/`
   - Dockerfile path: `apps/web/Dockerfile`
   - Build/Runtime env: `VITE_API_URL=https://<api-domain>.up.railway.app`, `VITE_GOOGLE_CLIENT_ID`
