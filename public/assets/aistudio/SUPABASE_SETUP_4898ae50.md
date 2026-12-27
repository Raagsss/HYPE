# HYPE Supabase Setup

## Configure the project

1. Create a Supabase project and run `supabase-schema.sql` in its SQL Editor. Re-run it after schema updates; it is written to be re-runnable.
2. In Authentication, enable Google as a provider. Add the Google OAuth client ID and client secret in Supabase; do not put the Google client secret in this repository.
3. In Authentication URL Configuration, set the Site URL and allow the app callback URL. For local testing, use `http://localhost:8000/index.html`. Add the production URL when deploying.
4. Copy the Supabase Project URL and publishable/anon key into `supabase-config.js`. These are public client settings. Never use a `service_role` key in the browser.
5. Start a local static server from this folder, for example `python -m http.server 8000`, and open `http://localhost:8000/index.html`.

Email/password sign-up creates athlete accounts. If email confirmation is enabled, users must confirm their address before signing in. Google sign-in creates an athlete profile using Google account details.

## Grant admin access

Create or sign in with the account that should administer HYPE. Then run this once in the Supabase SQL Editor, replacing the email:

```sql
update public.profiles
set role = 'admin'
where email = lower('admin@example.com');
```

Sign out and back in after promoting the account. The profile's role is read from the database, and row-level security restricts athlete data and race-review actions to authorized accounts.

Existing accounts and race records in the old browser-only prototype are not automatically imported into Supabase.

## Shareable profiles

The schema creates a random share token for each profile and exposes `get_hype_share_profile(token)` for public read-only pages. Share links show the profile name, avatar, crew/city/division, earned patches, and verified races only. Email, pending results, and rejected results remain private. Anyone with a share link can view that public information; avoid posting the link where you do not want it seen.
