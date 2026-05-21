# Tasklight — Team Task Manager

Full-stack team task manager built for the assignment. Projects, tasks, role-based access (Admin/Member), dashboards with overdue tracking.

**Stack:** Next.js 14 (App Router) · TypeScript · PostgreSQL · Prisma · Tailwind · JWT auth (HTTP-only cookies)

---

## Features

- 🔐 **Auth** — signup, login, logout. JWT in HTTP-only cookies. Passwords hashed with bcrypt.
- 📁 **Projects** — create, view, update, delete. Each project has an owner.
- 👥 **Teams** — invite by email, change roles, remove members. Per-project membership.
- ✅ **Tasks** — title, description, status (TODO / IN_PROGRESS / DONE), priority (LOW/MEDIUM/HIGH), due date, assignee.
- 🔒 **RBAC** — `ADMIN` can manage project and everyone's tasks. `MEMBER` can create tasks and edit their own (or those assigned to them). The project owner is the only one who can delete the project.
- 📊 **Dashboard** — counts by status, overdue across all projects, my assigned tasks, what's due this week.
- ✅ **Validation** — every API input goes through Zod. Errors return structured JSON.
- 🛡️ **Edge middleware** — protects routes server-side, redirects on missing/invalid session.

---

## Local setup

You need Node 18+ and a Postgres database (Docker, local install, or a free Neon/Supabase instance).

```bash
# 1. Install
npm install

# 2. Configure
cp .env.example .env
#   Edit .env and set DATABASE_URL + JWT_SECRET.
#   Generate a secret:  openssl rand -base64 32

# 3. Push schema to DB
npx prisma db push

# 4. (optional) seed demo data
npm run db:seed
#   → creates alice@demo.com / bob@demo.com / carol@demo.com  (password: password123)

# 5. Run
npm run dev
# → http://localhost:3000
```

---

## Deploy to Railway (5 minutes)

1. **Push to GitHub.** Create a repo and push this project.

2. **Sign in to Railway** at https://railway.app and click **New Project → Deploy from GitHub repo**. Pick your repo.

3. **Add a Postgres plugin.** In the project, click **+ New → Database → Add PostgreSQL**. Railway will set `DATABASE_URL` automatically and link it to your app.

4. **Add `JWT_SECRET`.** Open your app service → **Variables → New Variable**. Name `JWT_SECRET`, value a long random string. Generate one:
   ```bash
   openssl rand -base64 32
   ```
   Or use any password generator (32+ characters).

5. **Deploy.** Railway will run `npm run build` (which runs `prisma db push` to sync the schema) and then `npm run start`.

6. **Open the public URL.** From your app service → **Settings → Networking → Generate Domain**. You'll get something like `https://tasklight-production.up.railway.app`.

7. **Seed demo data (optional).** From the Railway app service → **Settings → Service → Custom Start Command**, *temporarily* set it to `npm run db:seed && npm run start`, redeploy once, then revert to `npm run start`. Or use Railway's CLI:
   ```bash
   railway run npm run db:seed
   ```

That's it — app is live.

---

## RBAC rules (full table)

| Action                          | Project ADMIN | Project MEMBER | Project owner only |
| ------------------------------- | :-----------: | :------------: | :----------------: |
| View project & tasks            | ✅            | ✅             |                    |
| Create task                     | ✅            | ✅             |                    |
| Edit/delete **any** task        | ✅            |                |                    |
| Edit/delete tasks I created     | ✅            | ✅             |                    |
| Update status of tasks I'm on   | ✅            | ✅             |                    |
| Add / remove members            | ✅            |                |                    |
| Promote / demote roles          | ✅            |                |                    |
| Update project name/description | ✅            |                |                    |
| Delete the project              |               |                | ✅                 |

Safety guarantees enforced server-side:
- The project owner can't be removed or demoted (would orphan the project).
- The last ADMIN can't be demoted or removed (promote someone else first).
- Assignees must already be project members.
- Non-members get `404` (not `403`) so we don't leak project existence.

---

## API reference

All endpoints return JSON. Auth is via the `ttm_session` HTTP-only cookie, set automatically by `/api/auth/login`.

### Auth
- `POST /api/auth/signup` — `{ email, name, password }` → creates user, sets session
- `POST /api/auth/login` — `{ email, password }` → sets session
- `POST /api/auth/logout` — clears session
- `GET /api/auth/me` — current user

### Projects
- `GET /api/projects` — list my projects
- `POST /api/projects` — `{ name, description? }` → I become ADMIN
- `GET /api/projects/:id` — project + members + tasks
- `PATCH /api/projects/:id` — `{ name?, description? }` (admin only)
- `DELETE /api/projects/:id` — owner only

### Members
- `GET /api/projects/:id/members` — list
- `POST /api/projects/:id/members` — `{ email, role }` (admin only)
- `PATCH /api/projects/:id/members/:userId` — `{ role }` (admin only)
- `DELETE /api/projects/:id/members/:userId` — (admin only)

### Tasks
- `GET /api/projects/:id/tasks` — list (members only)
- `POST /api/projects/:id/tasks` — `{ title, description?, status?, priority?, dueDate?, assigneeId? }`
- `GET /api/tasks/:id` — task detail
- `PATCH /api/tasks/:id` — partial update
- `DELETE /api/tasks/:id` — delete

### Dashboard
- `GET /api/dashboard` — counts + my tasks + upcoming + recent

### Users
- `GET /api/users/search?q=:query` — type-ahead for adding members (min 2 chars)

### Health
- `GET /api/health` — Railway healthcheck (200 OK)

---

## Project structure

```
app/
  (auth)/          login + signup pages
  (app)/           authenticated pages (dashboard, projects)
  api/             REST API route handlers
components/        client components (Navbar, ProjectView, modals, badges)
lib/
  db.ts            Prisma client singleton
  auth.ts          JWT sign/verify, password hashing, getCurrentUser
  rbac.ts          requireProjectAdmin, getTaskWithPermission
  api.ts           ApiError class + handle() wrapper for routes
  validations.ts   Zod schemas for every input shape
prisma/
  schema.prisma    DB schema (User, Project, ProjectMember, Task)
  seed.ts          demo data
middleware.ts      edge auth gate (JWT verify, redirect)
railway.json       Railway build config + healthcheck path
```

---

## Demo accounts (after seed)

| Email             | Password    | Role on demo project |
| ----------------- | ----------- | -------------------- |
| alice@demo.com    | password123 | Admin (owner)        |
| bob@demo.com      | password123 | Member               |
| carol@demo.com    | password123 | Member               |

---

## Design decisions worth mentioning in your interview

- **JWT in HTTP-only cookie**, not localStorage. Immune to XSS token theft. `sameSite: lax` blocks CSRF on cross-site POSTs while letting normal navigation work.
- **Validation centralised in `lib/validations.ts`** — Zod schemas reused between the API handler and the form. Single source of truth for input shape.
- **`requireProjectMembership` / `requireProjectAdmin` in `lib/rbac.ts`** — RBAC checks live in one file, every protected route calls them. Easy to audit.
- **404 vs 403** — non-members get 404 on a project they can't see. Doesn't leak project existence.
- **Last-admin guard** — server refuses to demote or remove the last admin. Project can't get orphaned.
- **Owner-only delete** — even admins can't delete the project; only the owner.
- **Optimistic UI on status changes** — instant feedback, rollback on error.

---

## Scripts

| Command              | What it does                            |
| -------------------- | --------------------------------------- |
| `npm run dev`        | dev server with hot reload              |
| `npm run build`      | generate Prisma client, push schema, build Next |
| `npm run start`      | production server                       |
| `npm run db:push`    | sync schema to DB (no migration files)  |
| `npm run db:migrate` | create a new migration (dev)            |
| `npm run db:seed`    | seed demo data                          |
| `npm run db:studio`  | open Prisma Studio                      |
