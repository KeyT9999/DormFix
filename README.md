# DormFix

A full-stack dormitory maintenance request tracker built for **Course 4 – The Modern AI Software Developer** (M3: Release Candidate). Students and dorm staff can submit, auto-triage, filter, comment on, and track room-maintenance requests backed by Prisma ORM (PostgreSQL in production, SQLite locally).

## Tech Stack
- **Frontend (`client/`):** React 19, Vite, TypeScript, plain CSS
- **Backend (`server/`):** Node.js, Express, TypeScript, Zod validation
- **Database:** Prisma ORM (v6) + SQLite locally
- **Monorepo:** npm workspaces (`client`, `server`)

## Prerequisites
- **Node.js** `v22+` (tested on `v24.12.0`) and **npm** `v10+`
- **Git**

## Quick Start (Clone → Run)

1. **Clone the repository and enter the project folder:**
   ```bash
   git clone https://github.com/KeyT9999/DormFix.git
   cd DormFix
   ```

2. **Create the local environment file from `.env.example`:**
   ```bash
   # macOS / Linux / Git Bash
   cp .env.example server/.env

   # Windows PowerShell
   Copy-Item .env.example server\.env
   ```

3. **Install all workspace dependencies:**
   ```bash
   npm install
   ```

4. **Create the local SQLite database and apply Prisma migrations:**
   ```bash
   npm run db:migrate
   ```

5. **Start both backend and frontend dev servers:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3000` (proxied automatically via `/api`)

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Starts `server` (port `3000`) and `client` (port `5173`) concurrently |
| `npm run build` | Type-checks and builds both `server` and `client` |
| `npm run lint` | Runs strict TypeScript checks (`tsc --noEmit`) across workspaces |
| `npm test` | Runs automated REST CRUD tests against the Express + SQLite API |
| `npm run db:migrate` | Applies Prisma schema migrations in `server/` and regenerates Prisma Client |

## Live Deployment (M4)
- **Frontend (Vercel):** Not recorded or verified in this repository. Deploy `client/` and add the production URL here.
- **Backend (Render):** Not recorded or verified in this repository. Deploy from the root `render.yaml` blueprint and add the service URL here.
- **Health Check:** After deployment, verify `GET /health` on the backend URL returns HTTP `200` and `"db": "ok"`.
- **Operations Docs:** [docs/runbook.md](docs/runbook.md) · [docs/postmortem-drill.md](docs/postmortem-drill.md) · [docs/security-report.md](docs/security-report.md)

## M4 Submission
- **Final report:** [docs/final-report.md](docs/final-report.md)
- **Demo Day slides:** [docs/demo-day.pdf](docs/demo-day.pdf) · [speaker run-sheet](docs/demo-day-slides.md)
- **AI Engineering Logs:** [Trần Kim Thắng](logs/tran-kim-thang.md) · [Võ Đình Hoàng](logs/vo-dinh-hoang.md) · [Đặng Văn Công Danh](logs/dang-van-cong-danh.md) · [Phan Thanh Tài](logs/phan-thanh-tai.md)
- **Peer evaluation:** Submit individually through the LMS.
- **Final checklist:** [docs/session10-handoff.md](docs/session10-handoff.md)

## REST API

All validation errors return HTTP `400` with `{ "error": "<message>" }`. Missing records return HTTP `404`. Unhandled errors return HTTP `500` with `{ "error": "Internal error", "requestId": "..." }`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health`, `/api/health` | Production health check verifying DB connectivity (`200` / `503`) |
| `POST` | `/api/auth/register` | Register a student account (staff requires `STAFF_INVITE_CODE`) |
| `POST` | `/api/auth/login` | Sign in and receive a signed Bearer token |
| `GET` | `/api/auth/me` | Return current authenticated user profile |
| `GET` | `/api/requests` | List/filter requests (`?status=`, `?category=`, `?q=`) |
| `GET` | `/api/requests/summary` | Global KPI counts (`open`, `inProgress`, `resolved`, `urgent`, `total`) |
| `POST` | `/api/requests/triage` | AI-assisted category & priority suggestion (`US-05`, auth required) |
| `GET` | `/api/requests/:id` | Get a single request by numeric ID |
| `POST` | `/api/requests` | Create a new request (auth required, validated with Zod) |
| `PUT` | `/api/requests/:id` | Update a request (owner or Dorm Staff only, else `403`) |
| `DELETE` | `/api/requests/:id` | Delete a request (owner or Dorm Staff only, else `403`, `204 No Content`) |
| `GET` | `/api/requests/:id/comments` | List technician notes in chronological order (`US-04`) |
| `POST` | `/api/requests/:id/comments` | Dorm Staff posts technician note & optional status update (`US-04`) |

### Example `POST /api/requests` Body
```json
{
  "title": "Leaking air conditioner",
  "description": "Water dripping onto study desk since last night.",
  "room": "A-304",
  "category": "plumbing",
  "priority": "high",
  "reporter": "Lan"
}
```

## Project Structure
```text
dormfix-app/
├── CLAUDE.md                 # Agent context, commands, conventions & workflow rules
├── .env.example              # Environment template (copy to server/.env; never commit .env)
├── docs/
│   ├── problem-statement.md  # M0 Problem Statement
│   └── PRD.md                # M1 Product Requirements Document (v1)
├── client/                   # React + Vite + TypeScript frontend
│   └── src/
│       ├── api/              # Typed fetch client for /api/requests
│       ├── components/       # RequestForm, RequestCard
│       ├── pages/            # RequestsPage
│       └── types/            # Shared frontend types
└── server/                   # Express + Prisma + Zod backend
    ├── prisma/               # schema.prisma + SQLite migrations
    ├── src/
    │   ├── lib/              # Prisma client singleton
    │   ├── routes/           # Express routers with Zod validation
    │   ├── schemas/          # Zod schemas and error formatter
    │   └── services/         # Business logic & Prisma queries
    └── tests/                # Automated CRUD integration tests
```

## Troubleshooting
- **Prisma fails with missing `DATABASE_URL`:** Make sure you copied `.env.example` to `server/.env`.
- **Port `3000` or `5173` already in use:** Stop the conflicting process or change `PORT` in `server/.env` (and update the proxy target in `client/vite.config.ts`).
- **Schema changed:** Run `npx prisma migrate dev --name <change>` inside `server/`.

## Team Roles (Rotated at Session 6)
| Member | Student ID | Sessions 1–5 | Sessions 6–10 |
|--------|------------|--------------|---------------|
| Trần Kim Thắng | `DE180020` | Tech lead | Security & DevOps lead |
| Võ Đình Hoàng | `DE190218` | Product/Spec owner | QA/Test lead |
| Đặng Văn Công Danh | `DE180814` | QA/Test lead | Tech lead |
| Phan Thanh Tài | `DE190491` | Security & DevOps lead | Product/Spec owner |

*(4-person team: Reviewer responsibilities are shared across all members.)*
