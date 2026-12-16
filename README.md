# Datalystic Core

A full-stack community platform for a data science organisation: public website, member portal and administration dashboard, built on **Next.js 15 (App Router) + TypeScript + Tailwind CSS + Supabase (Postgres, Auth, Storage)**.

This repository is **Phase 1 — Foundation**: design system, every public page, the complete database (all tables, constraints, Row Level Security and workflow functions), authentication, member profiles and portal, the admin dashboard, team management, task management and the contribution points ledger. Phase 2 and 3 features (reviewer and coordinator workspaces, file submissions, Kanban, badges UI, certificates, analytics) build on tables and policies that already exist and are tested.

## Quick start

```bash
npm install
cp .env.example .env.local        # fill in your Supabase URL and anon key
npm run dev                       # http://localhost:3000
```

Before the app works you need a Supabase project with the migrations applied. Follow **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** — it starts from "I don't have a Supabase project yet" and ends with a live Vercel deployment and your first administrator account.

## What's inside

| Area | Routes | Who can open it |
|---|---|---|
| Public website | `/`, `/about`, `/mission`, `/people`, `/people/[handle]`, `/council`, `/teams`, `/teams/[slug]`, `/activities`, `/activities/[slug]`, `/research`, `/articles`, `/articles/[slug]`, `/governance`, `/governance/[slug]`, `/join`, `/contact` | Everyone |
| Authentication | `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/confirm`, `/auth/signout` | Everyone |
| Member portal | `/portal`, `/portal/application`, `/portal/tasks`, `/portal/tasks/[id]`, `/portal/contributions`, `/portal/notifications`, `/portal/profile`, `/portal/settings` | Signed-in users (tasks and contributions need active membership) |
| Administration | `/admin`, `/admin/applications[/id]`, `/admin/members[/id]`, `/admin/teams[/id]`, `/admin/tasks[/id]`, `/admin/contributions`, `/admin/activities[/new|/id]`, `/admin/articles[/new|/id]`, `/admin/messages`, `/admin/audit` | Staff, by permission (see below) |

Each area has its own layout and navigation. The portal and admin sidebars are built from the signed-in user's permissions, so nobody sees a link to a page they can't use.

### Roles

| Role | Can do |
|---|---|
| Member | Work on assigned tasks, claim contribution points, appeal decisions, edit own profile |
| Reviewer | Evaluate submissions assigned to them (Phase 2 UI) |
| Team Coordinator | Create and assign tasks in their teams, review their team's work, propose points for team members |
| Executive Council | Review applications, manage teams, tasks, activities and articles, approve points |
| Administrator | Everything, plus roles, member status and the audit log |

Roles map to 17 fine-grained permissions in the `role_permissions` table, so you can change what a role can do without touching code.

## Project layout

```
src/
  app/
    (public)/        public website (shared header/footer layout)
    (auth)/          sign-in, registration, password reset
    auth/            email-link and sign-out route handlers
    portal/          member portal (own layout + sidebar)
    admin/           administration (own layout + permission-filtered sidebar)
  components/
    ui/              design system: buttons, form fields, tables, badges, empty states
    site/            public header, footer, hero visual, list components
    app/             portal/admin shell, sidebar, content forms
  lib/
    actions/         server actions (all mutations; validated with zod)
    data/            read queries (public, portal, admin)
    supabase/        server, browser and middleware clients
    auth.ts          viewer, roles, permissions, route guards
    validation.ts    shared zod schemas
  content/site.ts    organisation copy (mission, values, nav)
  middleware.ts      session refresh + protected-route redirects
supabase/
  migrations/        4 SQL migrations: schema, functions, security, storage
  tests/             105 database security & workflow tests
docs/                deployment, environment, security, API, testing, ER diagram
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Local development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run db:test` | Applies all migrations to a throwaway local Postgres and runs the security test suite |
| `npm run db:types` | Regenerates full Supabase types into `src/types/supabase.ts` |

## Documentation

- [Deployment & Supabase setup](docs/DEPLOYMENT.md)
- [Environment variables](docs/ENVIRONMENT.md)
- [Security model](docs/SECURITY.md)
- [API reference: server actions & database functions](docs/API.md)
- [Testing](docs/TESTING.md)
- [ER diagram](docs/ER-DIAGRAM.md)

## Content and data

The app ships with **no sample members, teams, activities or articles**. Everything on the public site comes from the database and shows a helpful empty state until real records exist. The only seeded rows are reference data: the five roles, 17 permissions, four badge definitions and two settings. Organisation copy that isn't data (mission statement, values, the joining process) lives in `src/content/site.ts`.
