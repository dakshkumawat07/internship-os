# Deployment Guide — InternshipOS

InternshipOS deploys as a modular monolith with three clean components:

1. **Database:** Managed PostgreSQL (Neon, Supabase, or Render Postgres)
2. **Backend API:** Node.js/Express container (`apps/api/Dockerfile`) on Render or Railway
3. **Frontend SPA:** Static Vite build (`apps/web/dist`) on Vercel

---

## Option A: Render (API + Postgres) + Vercel (Frontend)

### 1. Deploy API & PostgreSQL on Render
1. Sign in to [Render](https://render.com) and click **New + -> Blueprint**.
2. Connect the `dakshkumawat07/internship-os` GitHub repository.
3. Render automatically reads `render.yaml` and provisions:
   - `internship-os-db` (PostgreSQL)
   - `internship-os-api` (Docker service running `prisma migrate deploy` on boot)
4. After the first deploy succeeds, run the idempotent seed script once from the Render **Shell** tab:
   ```bash
   npx tsx prisma/seed.ts
   ```
5. Copy your live API URL (e.g., `https://internship-os-api.onrender.com`).

### 2. Deploy Frontend on Vercel
1. Sign in to [Vercel](https://vercel.com) and import `dakshkumawat07/internship-os`.
2. Vercel automatically reads `vercel.json` (`outputDirectory: apps/web/dist`).
3. Add environment variable:
   ```
   VITE_API_BASE_URL=https://internship-os-api.onrender.com/api/v1
   ```
4. Deploy and copy your Vercel URL (e.g., `https://internship-os.vercel.app`).

### 3. Lock CORS Allow-List on Render
Set `CORS_ALLOWED_ORIGIN` on the Render API service to your exact Vercel URL (no trailing slash, no wildcard `*`):
```
CORS_ALLOWED_ORIGIN=https://internship-os.vercel.app
```

---

## Option B: Neon / Supabase + Railway + Vercel

1. Create a PostgreSQL database in [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy its `DATABASE_URL`.
2. Run migrations and seed from your machine:
   ```bash
   DATABASE_URL="postgresql://..." npx prisma migrate deploy
   DATABASE_URL="postgresql://..." DEMO_USER_PASSWORD="choose-a-strong-password" npx tsx prisma/seed.ts
   ```
3. Deploy the API on [Railway](https://railway.app) using `railway.json` (set `NODE_ENV=production`, `PORT=4000`, `DATABASE_URL`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, and `CORS_ALLOWED_ORIGIN`).
4. Deploy the frontend on Vercel with `VITE_API_BASE_URL=https://<your-railway-domain>/api/v1`.

---

## Production Security Checklist
- [ ] `JWT_SECRET` and `REFRESH_TOKEN_SECRET` are distinct random strings >= 32 characters.
- [ ] `CORS_ALLOWED_ORIGIN` lists exact frontend origin(s) only — never `*`.
- [ ] `DATABASE_URL` uses SSL (`?sslmode=require`) on managed cloud Postgres.
- [ ] Verify `GET /health` returns `{ "status": "ok" }`.
- [ ] Verify `GET /api/v1/demo` loads the read-only recruiter demo without authentication.
