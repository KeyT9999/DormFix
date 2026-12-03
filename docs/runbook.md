# Runbook – DormFix

## Service overview
- **Frontend URL (Vercel):** `https://<your-vercel-app>.vercel.app` *(update after connecting Vercel)*
- **Backend URL (Render):** `https://<your-render-service>.onrender.com` *(update after connecting Render)*
- **Health check:** `GET /health` (and `GET /api/health`) → returns `200 { "status": "ok", "db": "ok", "uptimeSeconds": ... }` or `503 { "status": "error", "db": "unreachable" }`
- **Hosting:** Vercel (static React/Vite frontend) + Render Free Web Service (Express/Node backend)
- **Database:** Neon or Supabase PostgreSQL (free tier) in production; SQLite locally & in CI
- **Owners (on-call Sessions 6–10):** Trần Kim Thắng (`DE180020`, Security & DevOps lead) · Đặng Văn Công Danh (`DE180814`, Tech lead)

## Run locally
```bash
cp .env.example server/.env
npm install
npm run db:migrate
npm run dev
# Frontend: http://localhost:5173 | Backend: http://localhost:3000 | Health: http://localhost:3000/health
```

## Environment variables
| Name | Where set | Required | Purpose |
|------|-----------|----------|---------|
| `DATABASE_URL` | Render env / `server/.env` | Yes | PostgreSQL connection string (Neon/Supabase) in prod; `file:./dev.db` locally |
| `AUTH_SECRET` | Render env / `server/.env` | Yes | Signs HMAC-SHA256 session tokens (≥ 16 chars; server fails fast if unset) |
| `PORT` | Render env (auto) / `server/.env` | Yes | HTTP port (`3000` locally, Render injects automatically) |
| `CLIENT_ORIGIN` | Render env | Yes | Comma-separated allowed CORS origins (e.g. `https://dormfix.vercel.app`) |
| `STAFF_INVITE_CODE` | Render env | Optional | Invite secret required to register Dorm Staff accounts |
| `LLM_API_KEY` | Render env | Optional | API key for external OpenAI-compatible LLM (`US-05`); falls back to built-in rules if blank |
| `LLM_API_URL` | Render env | Optional | HTTPS-only LLM endpoint (defaults to OpenAI Chat Completions) |
| `LLM_MODEL` | Render env | Optional | LLM model name (default `gpt-4o-mini`) |
| `LOG_LEVEL` | Render env | Optional | Pino log level (`info` in prod, `silent` in test) |
| `VITE_API_URL` | Vercel env | Yes (prod) | Render backend base URL (leave blank locally to use Vite proxy) |

## Deploy
1. **Database (Neon / Supabase):** Create a free PostgreSQL database and copy the SSL connection string (`?sslmode=require`).
2. **Backend (Render):** New → **Blueprint** (uses `render.yaml`) or **Web Service** connected to `KeyT9999/DormFix`:
   - Build command: `npm ci && npm run db:generate:pg --workspace=server && npm run build --workspace=server && npm run db:push:pg --workspace=server`
   - Start command: `npm run start --workspace=server`
   - Health check path: `/health`
   - Configure `DATABASE_URL`, `AUTH_SECRET`, `CLIENT_ORIGIN`, and optional `STAFF_INVITE_CODE` / `LLM_API_KEY`.
3. **Frontend (Vercel):** Import `KeyT9999/DormFix` → Root Directory: `client` → Framework: `Vite` → set `VITE_API_URL=https://<render-url>` → Deploy.
4. **Auto-deploy:** Merging any green PR into `main` automatically deploys both Render and Vercel.
5. **Post-deploy verification:**
   - Check `curl https://<render-url>/health` returns HTTP `200` and `"db": "ok"`.
   - Open the Vercel URL on a mobile phone (`375 px`) and run Register → Suggest Category & Priority → Create → Reload → Delete.

## Roll back
- **Render:** Dashboard → Service → **Events / Deploys** → pick the last green deploy → click **Rollback to this deploy**.
- **Vercel:** Dashboard → Project → **Deployments** → pick previous production deployment → **⋯ → Promote to Production**.
- **Git revert (code rollback):** `git revert <bad-merge-sha> -m 1` on a hotfix branch → open PR → CI green → merge to `main`.

## Known issues / common alerts
| Symptom | Likely cause | First action |
|---------|-------------|--------------|
| First request after 15+ min idle takes 30–60 s | Render free-tier cold start | Warm up `GET /health` 2 minutes before demos |
| `GET /health` returns `503 { "db": "unreachable" }` | Wrong/expired `DATABASE_URL` or paused Supabase/Neon DB | Check Render env `DATABASE_URL`, wake DB in Neon/Supabase console, inspect Pino `"level":50` logs |
| Browser shows CORS error on API calls | `CLIENT_ORIGIN` on Render does not match exact Vercel URL (trailing slash mismatch) | Update `CLIENT_ORIGIN` without trailing slash and redeploy |
| `POST /api/requests/triage` shows `"Auto-triage unavailable"` | Upstream LLM API timeout (> 4.5 s), quota exceeded, or invalid `LLM_API_KEY` | Check Render logs filtered by `requestId`; unset `LLM_API_KEY` to fall back to deterministic rules |
| Server exits immediately on boot | Missing `DATABASE_URL` or `AUTH_SECRET < 16` chars (`validateEnv()` fail-fast) | Set missing variable in Render dashboard and restart |
