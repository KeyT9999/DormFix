# DormFix

A full-stack dormitory maintenance request tracker built for **Course 4 – The Modern AI Software Developer** (M1: Spec & Scaffold). Students can submit, view, edit, filter, and delete room-maintenance requests backed by SQLite via Prisma ORM.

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

## REST API (`Request` CRUD)

All validation errors return HTTP `400` with `{ "error": "<message>" }`. Missing records return HTTP `404` with `{ "error": "Request not found" }`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server health check (`{ "status": "ok" }`) |
| `GET` | `/api/requests` | List all requests (optional query: `?status=open\|in_progress\|resolved`) |
| `GET` | `/api/requests/:id` | Get a single request by numeric ID |
| `POST` | `/api/requests` | Create a new request (validated with Zod) |
| `PUT` | `/api/requests/:id` | Update one or more fields on an existing request |
| `DELETE` | `/api/requests/:id` | Delete a request (`204 No Content`) |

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
