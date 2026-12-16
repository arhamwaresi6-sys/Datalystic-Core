# API reference

The app has no separate REST layer. Pages read data with server-side queries in `src/lib/data/*`, and every change goes through a **server action** in `src/lib/actions/*`. Privileged changes call a **database function** (RPC) that re-checks permissions. All of them run as the signed-in user, so Row Level Security applies throughout.

Server actions share one contract (`src/lib/actions/result.ts`):

```ts
type ActionState = {
  status: 'idle' | 'success' | 'error'
  message?: string                       // shown under the form
  fieldErrors?: Record<string, string>   // shown under each field
}
```

Database errors are translated into plain-language messages by `fromDb()`: unique violations, check failures, permission errors, and messages raised by the workflow functions.

## Server actions

### Public & auth — `actions/contact.ts`, `actions/auth.ts`

| Action | Used by | Effect |
|---|---|---|
| `sendContactMessage` | `/contact` | Inserts into `contact_messages` (honeypot-protected) |
| `signIn` | `/login` | Password sign-in, then redirects to a safe `next` path |
| `signUp` | `/register` | Creates the auth user (profile is created by trigger) and sends verification |
| `resendVerification` | `/verify-email` | Re-sends the sign-up email |
| `requestPasswordReset` | `/forgot-password` | Sends a reset link; same response whether or not the account exists |
| `updatePassword` | `/reset-password`, `/portal/settings` | Sets a new password for the current session |
| `changeEmail` | `/portal/settings` | Starts a confirmed email change |

### Member — `actions/profile.ts`, `actions/tasks.ts`, `actions/points.ts`

| Action | Permission | Calls |
|---|---|---|
| `updateProfile` | Signed in | `UPDATE profiles` (own row, permitted columns only) |
| `uploadAvatar` | Signed in | Storage `avatars/<uid>/…` then `UPDATE profiles.avatar_path` |
| `submitApplication` | Signed in, not active | `submit_membership_application()` |
| `markNotificationsRead` | Signed in | `mark_notifications_read()` |
| `updateMyAssignment` | Active member | `update_my_assignment()` |
| `submitClaim` | Active member | `submit_contribution_claim()` |
| `appealEntry` | Active member | `appeal_points()` |

### Staff — `actions/tasks.ts`, `actions/points.ts`, `actions/admin.ts`, `actions/content.ts`

| Action | Permission | Calls |
|---|---|---|
| `createTask`, `updateTask` | `tasks.manage` or team coordinator | `INSERT/UPDATE tasks` (RLS-checked) |
| `assignTask`, `unassignTask` | same | `assign_task()`, `unassign_task()` |
| `reviewAssignment` | same | `review_assignment()` |
| `proposePoints` | `points.award` or `points.review` | `propose_points()` |
| `reviewPoints` | `points.review` | `review_points()` |
| `reviewApplication` | `applications.review` | `review_membership_application()` |
| `updateMember` | `members.manage` | `admin_update_member()` |
| `setRole` | `roles.manage` | `set_member_role()` |
| `createTeam`, `updateTeam` | `teams.manage` | `INSERT/UPDATE teams` |
| `setTeamMember`, `removeTeamMember` | `teams.manage` | `set_team_member()`, `remove_team_member()` |
| `saveActivity`, `deleteActivity` | `activities.manage` | `INSERT/UPDATE/DELETE activities` |
| `addMilestone`, `toggleMilestone` | `activities.manage` | `INSERT/UPDATE milestones` |
| `saveArticle`, `setArticleStatus`, `uploadCover`, `deleteArticle` | `content.manage` | `articles` table + `article-covers` bucket |
| `setMessageStatus` | `messages.view` | `UPDATE contact_messages.status` |

## Database functions (RPC)

All are `SECURITY DEFINER` with `search_path = ''`, and callable by `authenticated` unless noted. Each raises a readable exception on failure.

| Function | Checks | Does |
|---|---|---|
| `submit_membership_application(full_name, affiliation, category, experience, interests[], motivation, portfolio_url)` | signed in, not active, applications open, one open application | Creates the application |
| `review_membership_application(id, decision, note)` | `applications.review`, not own | Approve → activate + Member role + notify; reject/waitlist → notify |
| `admin_update_member(member_id, status, category)` | `members.manage`, can't suspend self | Updates status/category (audited) |
| `set_member_role(member_id, role, grant)` | `roles.manage`, can't exceed own rank, keeps ≥1 admin | Grants or revokes a role |
| `set_team_member(team_id, member_id, team_role)` | `teams.manage`, active member | Adds/updates membership; coordinators get the role |
| `remove_team_member(team_id, member_id)` | `teams.manage` | Removes; drops coordinator role if no longer coordinating |
| `assign_task(task_id, member_ids[])` | manager of task; coordinators only their team | Creates assignments, notifies, returns count |
| `unassign_task(assignment_id)` | manager of task; not approved | Deletes assignment |
| `update_my_assignment(assignment_id, status, note)` | own assignment, valid transition | assigned → in_progress → submitted |
| `review_assignment(assignment_id, decision, note)` | manager of task, not own, submitted | Approve → ledger entry + maybe complete task; or request changes |
| `submit_contribution_claim(points, category, reason, evidence_url, activity_id)` | active, ≤ `points.max_claim`, ≤10 pending | Pending claim |
| `propose_points(member_id, points, category, reason, evidence_url, parent_entry_id)` | award/review; not self; coordinators only their teams | Pending manual award or adjustment |
| `review_points(entry_id, approve, note)` | `points.review`, not beneficiary, not proposer, note on reject | Decides the entry, notifies |
| `appeal_points(entry_id, reason)` | owner, rejected, once | Pending appeal entry |
| `mark_notifications_read(ids[] \| null)` | own | Marks read, returns count |
| `my_contribution_summary()` | signed in | `{approved, pending, rank, ranked_members}` |
| `admin_overview()` | `analytics.view` or `members.view_all` | Dashboard counters |
| `public_stats()` | anyone | Public counts of members, teams, activities, articles |
| `bootstrap_admin(email)` | **database owner only** | One-time first-admin setup |

Helper predicates used in policies (callable by anyone, return booleans about the caller): `has_permission`, `has_role`, `is_active_member`, `is_team_member`, `is_team_coordinator`, `can_manage_task`, `coordinates_member`.

## Read models

| Source | Visible to |
|---|---|
| `member_directory` view | Public profiles to everyone; all active members to signed-in active members. No email/status |
| `team_directory` view | Active teams with member counts and coordinator names |
| Tables | Per RLS policies in migration 0003. See docs/SECURITY.md |
