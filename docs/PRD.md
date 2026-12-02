# PRD – DormFix (v1)

> Product Requirements Document written for **humans and coding agents**. Keep it short, specific and testable.
> Commit it as `docs/PRD.md` and update it whenever scope changes.

## 1. Goal
DormFix lets university dormitory residents submit structured room-maintenance requests and track repair progress from *Open* to *Resolved*, replacing scattered Zalo messages and paper front-desk logs.

## 2. Users & roles
| Role | Description | What they can do |
|------|-------------|------------------|
| Guest | Not signed in | View public landing page and sign up / sign in (after US-02) |
| Student (Member) | Signed-in dorm resident | Create maintenance requests, view requests, edit or delete their own *Open* requests |
| Dorm Staff (Admin) | Dorm maintenance coordinator | View all requests across blocks, update status (`open` → `in_progress` → `resolved`), post resolution notes |

*(Note: In M1 / Session 2, `US-01` runs without authentication so the core CRUD flow is testable immediately. Auth and owner-only checks arrive in `US-02` in Session 3.)*

## 3. User stories & acceptance criteria
MoSCoW priority: **Must** (core MVP, 5 stories) / **Should** / **Could** / **Won't** (this course).

### US-01 (Must) – Create, view, edit, and delete maintenance requests *(Target: M1 / Session 2)*
**As a** dorm student, **I want** to create, view, edit, and delete maintenance requests for my room, **so that** broken equipment is logged clearly and stays up to date.

Acceptance criteria (Given / When / Then):
- **Given** I am on the Requests page, **when** I submit the form with valid `title` (3–100 chars), `room` (e.g., `A-304`), `category`, `priority`, `reporter`, and `description`, **then** the server saves the request in SQLite (`201 Created`) and the new card appears at the top of the list with status `open` and persists after a page reload.
- **Given** the `title` field is empty (or fewer than 3 characters), **when** I click Submit, **then** I see `"Title is required"` (or a length validation message) and no HTTP request is sent; if an invalid payload is sent directly to `POST /api/requests`, the API returns HTTP `400` with `{ "error": "..." }`.
- **Given** an existing request is displayed in the list, **when** I click **Edit**, change its description or priority, and click **Save Changes**, **then** `PUT /api/requests/:id` returns HTTP `200` and the updated values are shown immediately and persist after reload.
- **Given** an existing request is displayed in the list, **when** I click **Delete** and confirm, **then** `DELETE /api/requests/:id` returns HTTP `204` and the request disappears from both the UI list and the database.

### US-02 (Must) – Sign up, sign in, and owner-only permissions *(Target: Session 3)*
**As a** dorm student, **I want** an account with email and password, **so that** only I (or Dorm Staff) can edit or delete my maintenance requests.

Acceptance criteria (Given / When / Then):
- **Given** a new student submits a valid email and a password of at least 8 characters, **when** `POST /api/auth/register` runs, **then** the password is stored as a salted hash (never plaintext) and a session token is returned.
- **Given** Student A created Request #10, **when** Student B sends `PUT /api/requests/10` or `DELETE /api/requests/10`, **then** the server rejects the request with HTTP `403` and `{ "error": "Forbidden" }` and leaves the record unchanged.

### US-03 (Must) – Filter and search requests *(Target: Session 3)*
**As a** dorm resident or staff member, **I want** to filter requests by status and search by room or keyword, **so that** I can locate open issues in my building quickly.

Acceptance criteria (Given / When / Then):
- **Given** the database contains requests with statuses `open`, `in_progress`, and `resolved`, **when** I select the `open` status filter, **then** only requests with `status = "open"` are displayed and the count matches the filtered list.
- **Given** 20 requests exist across blocks A and B, **when** I search for `"A-304"`, **then** only requests whose room, title, or description matches `"A-304"` (case-insensitive) appear in under 500 ms.

### US-04 (Must) – Dorm Staff status updates & resolution notes *(Target: Sessions 4–5)*
**As a** dorm staff member, **I want** to update a ticket's status and attach a technician note (`Comment`), **so that** students know when repairs are scheduled or finished.

Acceptance criteria (Given / When / Then):
- **Given** I am signed in with the `staff` role viewing Request #10, **when** I post a note `"Technician scheduled at 14:00"` and change status to `in_progress`, **then** `POST /api/requests/10/comments` returns HTTP `201`, the comment appears in chronological order, and the request status updates to `in_progress`.
- **Given** a comment body is empty or whitespace-only, **when** I submit it, **then** the server returns HTTP `400` with `{ "error": "Comment cannot be empty" }` and saves nothing.

### US-05 (Must) – AI-assisted triage suggestion *(Target: Sessions 5–6)*
**As a** dorm student or staff member, **I want** the app to suggest a category and priority from my plain-text issue description using an LLM API, **so that** urgent hazards (like electrical sparks or water leaks) are prioritized accurately.

Acceptance criteria (Given / When / Then):
- **Given** I enter `"Water is leaking rapidly from the ceiling above my desk"` and click **Suggest Category & Priority**, **then** `POST /api/requests/triage` responds within 5 seconds with valid `{ "category": "plumbing", "priority": "urgent" }` values matching our schema.
- **Given** the external LLM API times out or returns an error, **when** I click **Suggest Category & Priority**, **then** the UI shows a non-blocking message `"Auto-triage unavailable; please choose manually"` and I can still submit the request normally.

### US-06 (Should) – Duplicate room-issue warning
**As a** student submitting a request for room `A-304`, **I want** to see existing open requests for `A-304`, **so that** roommates do not submit duplicate tickets for the same broken item.

### US-07 (Could) – Export monthly maintenance summary (CSV)
**As a** dorm manager, **I want** to export resolved requests as a CSV file, **so that** I can attach it to monthly dorm reports.

### US-08 (Won't) – Out-of-scope features for this course
Mobile native app, photo/video binary storage, online repair fee payment, real-time WebSocket chat, and university SSO integration.

## 4. Data model (first version)
| Entity | Key fields | Relations |
|--------|-----------|-----------|
| `Request` *(M1)* | `id`, `title`, `description`, `room`, `category`, `priority`, `status`, `reporter`, `createdAt`, `updatedAt` | `n–1 User` (from S3), `1–n Comment` (from S4) |
| `User` *(S3)* | `id`, `email`, `passwordHash`, `name`, `role` (`student` \| `staff`), `createdAt` | `1–n Request`, `1–n Comment` |
| `Comment` *(S4)* | `id`, `requestId`, `authorId`, `body`, `createdAt` | `n–1 Request`, `n–1 User` |

## 5. Main screens / flow
1. **Requests Board (`/`):** Header with status summary counts, status filter bar, create/edit Request form, and list of Request cards with inline Edit / Status / Delete controls.
2. **Sign In / Register (`/login`, `/register` – S3):** Email + password forms with validation.
3. **Request Detail & Notes (`/requests/:id` – S4):** Full request metadata, status selector (staff), and chronological `Comment` thread.

## 6. Non-functional requirements (measurable)
- **Performance:** `GET /api/requests` and the Requests list page render 50 requests in `< 1 s` on localhost.
- **Validation & error contract:** Every `POST`/`PUT` body is validated server-side with `zod`; invalid inputs return HTTP `400` with `{ "error": "<message>" }`.
- **Security (S3 & S7):** Passwords hashed with bcrypt/scrypt; ownership and role checks enforced on the server; zero secrets committed to Git.
- **Responsiveness:** All primary controls (create, edit, delete, filter) remain usable without horizontal scroll on a `375 px` wide phone viewport.

## 7. Out of scope
- Native iOS / Android applications
- Image or video file uploads and cloud object storage
- Online payments, repair fee billing, or fine calculation
- Real-time chat / WebSocket messaging between students and technicians
- University SSO / LDAP authentication
- SMS, Zalo OA, or push notifications
- Technician shift scheduling and spare-parts inventory management

## 8. Constraints
- **Tech stack:** React + Vite + TypeScript (`client/`), Node.js + Express + TypeScript (`server/`), Prisma ORM with SQLite locally (PostgreSQL on Render/Neon/Supabase in Session 9), `zod` validation, single GitHub repo with npm workspaces.
- **Timeline:** 7 weeks part-time across a team of 4–5 students.
- **Budget:** Free tiers only (no paid APIs or paid hosting plans).

## 9. Open questions
1. Should students be able to see requests from *all* dorm rooms (to spot building-wide Wi-Fi/water outages) or only their own room? *(Current assumption: all rooms visible, reporter name shown, edit/delete restricted to owner once auth lands in S3.)*
2. Which free-tier LLM provider/key will the team use for `US-05` in Session 5?
3. What exact dorm block/room code format should be accepted (e.g., `A-304`, `B102`, `Dom C 205`)? *(Current rule: non-empty string, 2–20 chars.)*
