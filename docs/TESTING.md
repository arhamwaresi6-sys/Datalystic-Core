# Testing

## Database security & workflow tests (automated)

`supabase/tests/10_security_tests.sql` contains **105 assertions**. Each block impersonates a real user the same way Supabase's API does (JWT `sub` claim + `anon`/`authenticated` role) and checks what that user can and cannot do.

```bash
npm run db:test          # needs a local PostgreSQL 15+ (psql on PATH)
```

The runner creates a throwaway database, installs a minimal stand-in for Supabase's `auth` and `storage` schemas (`tests/00_supabase_shim.sql`), applies all migrations in order, then runs the suite. It exits non-zero if any assertion fails.

**Last run: 105 passed, 0 failed** (PostgreSQL 16).

Coverage:

| Area | Examples of what's verified |
|---|---|
| Sign-up | Trigger creates a pending profile and copies the name from sign-up metadata |
| Anonymous visitors | Can read roles and public content; cannot read profiles, audit log or contact messages; cannot call workflows; contact form validated |
| Applications | Duplicate open applications blocked, motivation length enforced, applicants can't approve, decisions are final, approval activates and grants Member |
| Roles | Only admins grant roles, no granting above your own rank, last admin can't be removed, pending users can't hold roles |
| Profiles | Members edit only their own row and only permitted columns; handle format enforced; status changes audited |
| Teams | Members can't create teams; pending users can't join; coordinator role granted automatically |
| Tasks | Coordinators create tasks only in their own team and assign only their team's members; non-members can't see team tasks; members can't approve or review their own work; approval writes the ledger entry and completes the task |
| Ledger | Immutable after decision, undeletable, self-approval blocked by constraint, no direct inserts, claims capped, rejection requires a note, proposer ≠ approver, one appeal per entry, coordinators see and propose only for their team |
| Content | Drafts hidden from the public, publishing requires a date, members and anonymous users can't edit |
| Notifications & audit | Members see and mark only their own; nobody can forge audit entries |
| Storage | Own avatar folder only, covers need content permission, private submission files invisible to other members |
| Suspension | Admins can't suspend themselves; suspended members lose every permission |

## Application checks

- **Type check**: `npm run typecheck`. All application code type-checks under `strict` mode.
- **Build**: `npm run build`, which also validates route exports and server/client boundaries.

## Manual end-to-end checklist

Run through this after deploying to a fresh Supabase project. Use three browsers or profiles: **Admin**, **Coordinator** and **Member**.

**Public site**
- [ ] Every header and footer link opens its own page; dropdowns work by mouse and keyboard (Tab)
- [ ] Mobile menu (≤ 1024 px) opens, navigates and closes
- [ ] Theme toggle switches light/dark and persists after reload
- [ ] Empty states show on People, Teams, Activities, Articles and Governance before data exists
- [ ] Contact form: validation errors on empty submit, success message on valid submit; message appears in Admin → Messages

**Authentication**
- [ ] Register → verification email → link lands on `/portal/application` signed in
- [ ] Wrong password shows an error; unconfirmed email shows the "confirm first" message
- [ ] Forgot password → email → `/reset-password` → new password works
- [ ] `/portal` and `/admin` redirect to `/login?next=…` when signed out, and back after sign-in

**Membership**
- [ ] Member submits application → appears in Admin → Applications
- [ ] Admin approves → member gets a notification; portal unlocks Tasks and Contributions
- [ ] Member (non-staff) visiting `/admin` is sent back to the portal with a notice

**Teams & tasks**
- [ ] Admin creates a team, adds Coordinator as coordinator and Member as member
- [ ] Coordinator sees Administration → Tasks only; creates a task in their team and assigns Member
- [ ] Member sees the task, marks in progress, submits with a note
- [ ] Coordinator requests changes → Member sees the note → resubmits → Coordinator approves
- [ ] Member's Contributions shows the task points as approved

**Points**
- [ ] Member claims points → Admin approves from Contributions
- [ ] Admin proposes points for Member → Admin can't approve them (another council member must)
- [ ] A rejected claim can be appealed exactly once

**Content**
- [ ] Create activity as draft → not visible publicly → set to Planned → visible at `/activities/slug`
- [ ] Add milestones and mark one done → shown on the public activity page
- [ ] Create article → publish → visible on `/articles`, homepage and Research (if category matches)
- [ ] Upload avatar and article cover; both display

**Audit**
- [ ] Admin → Audit log lists the role grants, approvals and status changes made above
