# Environment variables

| Variable | Required | Where to find it | Exposed to browser |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase → Project Settings → API → Project URL | Yes (safe) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase → Project Settings → API → `anon` / publishable key | Yes (safe — RLS protects data) |
| `NEXT_PUBLIC_SITE_URL` | Yes in production | Your site's public URL, e.g. `https://datalystic.org` | Yes |

Locally, put these in `.env.local` (git-ignored). On Vercel, add them under Project → Settings → Environment Variables for Production, Preview and Development.

## What is deliberately *not* here

**The service-role key is never used by this application.** Every query runs as the signed-in user (or anonymous visitor) so Row Level Security is always enforced. Privileged operations go through `SECURITY DEFINER` database functions that check permissions themselves.

If you later add server-only jobs that genuinely need the service-role key (for example a scheduled certificate generator in Phase 3):

- name it without the `NEXT_PUBLIC_` prefix, e.g. `SUPABASE_SERVICE_ROLE_KEY`
- import it only from files that start with `import 'server-only'`
- never commit it; set it only in Vercel's environment settings

## `NEXT_PUBLIC_SITE_URL`

Used to build the links in verification, password-reset and email-change emails. It must exactly match an entry in Supabase → Authentication → URL Configuration → Redirect URLs, or Supabase will refuse to redirect.
