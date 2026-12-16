# Deployment

From zero to a live site in about 20 minutes. You need a GitHub account, a [Supabase](https://supabase.com) account and a [Vercel](https://vercel.com) account (free tiers are enough).

## 1. Create the Supabase project

1. In Supabase, click **New project**. Pick an organisation, name it `datalystic-core`, set a strong database password (store it in a password manager) and choose the region closest to your members.
2. Wait for the project to finish provisioning.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon / publishable** key. You'll need both in steps 3 and 5.

## 2. Apply the database migrations

**Option A — Supabase CLI (recommended; keeps migrations versioned)**

```bash
npm install -g supabase          # or: brew install supabase/tap/supabase
supabase login
supabase link --project-ref YOUR-PROJECT-REF   # the ref is in your project URL
supabase db push                                # applies supabase/migrations/*.sql in order
```

**Option B — SQL editor**

Open **SQL Editor** in the Supabase dashboard and run each file in `supabase/migrations/` **in filename order**, one at a time:

1. `20261216000001_schema.sql`
2. `20261216000002_functions.sql`
3. `20261216000003_security.sql`
4. `20261216000004_storage.sql`

Check under **Database → Tables** that you see 26 tables, each marked "RLS enabled", and under **Storage** that the buckets `avatars`, `article-covers` and `submissions` exist.

> Supabase's Security Advisor will flag `member_directory` and `team_directory` as "security definer views". That is intentional: they expose a fixed set of non-sensitive columns (never email or status) so the public directory works without opening the `profiles` table. See docs/SECURITY.md.

## 3. Configure authentication

In **Authentication → Sign In / Providers → Email**:

- Keep **Email** enabled and **Confirm email** turned on.
- Set the minimum password length to 10 (the app also enforces this).

In **Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` for now (change in step 6).
- **Redirect URLs**: add `http://localhost:3000/auth/confirm` and, after deploying, `https://YOUR-DOMAIN/auth/confirm`.

**Email delivery.** Supabase's built-in email sender is rate-limited and meant for testing. Before launch, add your own SMTP provider (Resend, Postmark, SES…) under **Project Settings → Authentication → SMTP Settings**.

## 4. Run locally

```bash
npm install
cp .env.example .env.local
# edit .env.local with the URL and anon key from step 1
npm run dev
```

Open http://localhost:3000 and click **Join the community → Create an account**. Confirm the email, and you'll land on the membership application.

## 5. Create the first administrator

Nobody can approve the first application, so promote yourself once:

1. Register and confirm your email through the site.
2. In Supabase **SQL Editor**, run:

   ```sql
   select public.bootstrap_admin('you@example.com');
   ```

3. Sign out and back in. You now have **Administration** in the header. From there, grant the Executive Council role to others under **Members**.

`bootstrap_admin` can only be called from the SQL editor (database owner); the app has no way to call it.

## 6. Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project**, import the repository. The framework preset (Next.js) is detected automatically.
3. Add the environment variables from docs/ENVIRONMENT.md, with `NEXT_PUBLIC_SITE_URL` set to your production URL.
4. Deploy.
5. Back in Supabase **Authentication → URL Configuration**, set **Site URL** to the production URL and add `https://YOUR-DOMAIN/auth/confirm` to Redirect URLs. For preview deployments, also add `https://*-YOUR-TEAM.vercel.app/auth/confirm`.

## 7. Launch checklist

- [ ] Custom SMTP configured and a test sign-up email received
- [ ] First administrator bootstrapped; at least one other Executive Council member (so nobody approves their own work)
- [ ] Governance documents published (constitution, code of conduct): the register page refers to the code of conduct
- [ ] `src/content/site.ts` updated with your real mission, values and contact email
- [ ] Supabase → Database → Backups enabled (Pro plan) or a scheduled `pg_dump`
- [ ] `npm run db:test` passes against a local copy after any schema change

## Updating the schema later

Add a new file in `supabase/migrations/` with a later timestamp (never edit applied migrations), add tests to `supabase/tests/10_security_tests.sql`, run `npm run db:test`, then `supabase db push`.
