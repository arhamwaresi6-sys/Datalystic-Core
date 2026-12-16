# Security model

Permissions are enforced in three layers. The UI hides what you can't use, but **only the server and database decide** what actually happens.

| Layer | Where | What it does |
|---|---|---|
| 1. Routing | `src/middleware.ts`, `src/lib/auth.ts` | Unauthenticated visitors are redirected away from `/portal` and `/admin`; each admin page calls `requirePermission(...)` before rendering |
| 2. Server actions | `src/lib/actions/*` | Every mutation re-checks the session, validates input with zod, and runs as the signed-in user |
| 3. Database | `supabase/migrations/*` | Row Level Security on all 26 tables, column-level grants, and permission-checked workflow functions |

Layer 3 alone is sufficient: even someone calling the Supabase API directly with a valid session can do no more than the policies allow. That's what the test suite verifies.

## Database principles

- **Deny by default.** Supabase grants `ALL` on new tables to `anon` and `authenticated`. Migration 0003 revokes everything and grants back only what each role needs, including for future tables.
- **RLS on every table** (26/26), 68 policies across `public` and `storage`.
- **Column-level grants.** Members can update only harmless profile columns (name, bio, links…). `status`, `membership_category` and `email` change only through audited functions.
- **Workflows as `SECURITY DEFINER` functions** with `search_path = ''`. Each checks `auth.uid()` and `has_permission()` before acting. Direct `INSERT`/`UPDATE` on applications, roles, assignments and the ledger is impossible for clients.
- **Suspended members lose all permissions instantly**: `has_permission()` only counts roles of `active` profiles.
- **No service-role key in the app.** See docs/ENVIRONMENT.md.

## Contribution ledger integrity

- `CHECK (reviewed_by <> member_id)`: the beneficiary can never be the approver, enforced by the table itself.
- Points proposed by a reviewer must be approved by a **different** reviewer.
- Ledger rows are **append-only**: a trigger blocks deletes and any change other than the single pending → decided transition. Corrections are new `adjustment` entries that reference the original.
- One appeal per rejected entry (partial unique index); appeals can't be appealed.
- Task points are awarded once per member per task (partial unique index).

## Public data exposure

The public directory reads from two views, `member_directory` and `team_directory`. They run with the owner's rights so they can be read without opening `profiles`, but they:

- return only active members, and only `is_public` ones to anonymous visitors
- expose a fixed set of non-sensitive columns; **email, status and timestamps are never included**

Supabase's Security Advisor flags these as "security definer views"; this is expected and reviewed.

## Storage

| Bucket | Read | Write |
|---|---|---|
| `avatars` (public) | Anyone | Only into the folder named after your own user ID |
| `article-covers` (public) | Anyone | `content.manage` permission |
| `submissions` (private) | Owner, managers of the task, assigned reviewers | Active members, own folder only, never overwrite or delete |

Bucket-level size and MIME limits are set in migration 0004, and server actions re-check type and size.

## Audit log

Triggers on 13 sensitive tables (plus profile status changes) write to `audit_logs`, recording who changed what, with before/after values for updates. Clients can't insert, update or delete audit rows; only `audit.view` can read them.

## Application hardening

- Sessions are validated with `supabase.auth.getUser()` (verifies the JWT with Supabase Auth), never `getSession()` alone.
- Post-login redirects accept only same-site relative paths (open-redirect protection).
- Password reset responses are identical whether or not the account exists.
- Markdown is rendered with raw HTML disabled (`skipHtml`), so member-authored content can't inject scripts.
- Search inputs are stripped of PostgREST filter syntax before use.
- The contact form has a honeypot field and database-level length/format checks.
- Security headers: HSTS, `X-Frame-Options: DENY`, `nosniff`, strict referrer policy, restrictive permissions policy (`next.config.ts`).
- Notification links are constrained to internal paths by a `CHECK` constraint.

## Known limits (Phase 1)

- No rate limiting on the contact form beyond Supabase's API limits. Add Vercel WAF rules or an Upstash rate limiter before heavy public traffic.
- No Content Security Policy yet: Next.js inline scripts need nonces, which is easiest to add alongside the final analytics/embeds choice in Phase 3.
