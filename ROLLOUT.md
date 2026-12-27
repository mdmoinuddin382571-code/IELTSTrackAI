# IELTS Track AI review branch — staging gates

Do not promote yet. Confirm whether the GitHub repository was renamed from IELTSTrack to IELTSTrackAI and check the existing Vercel project's Git settings for its production branch. Authenticate GitHub CLI, verify `gh repo view` and `git remote -v`, then publish only the review branch with `git push upstream HEAD:refs/heads/figma/integrate-make` once confirmed.

1. Back up the existing database. On isolated staging, compare migration history and the managed auth.users and auth.sessions schemas before applying pending SQL in supabase/migrations in order. Verify KV data and profile counts. Never reset the database.
2. Verify Supabase URL, anon and service role secrets and OPENROUTER_API_KEY in Edge settings. Redeploy the server function via Make settings to make-server-15330f1a, including sibling modules. The new frontend and server must ship together: old sessions require fresh login. Keep previous versions for rollback.
3. Configure SMTP, SMS provider, short OTP expiry and templates with {{ .Token }} for recovery and contact updates. Keep secure email change enabled. **Blocker:** dual confirmation cannot reach the initial login.invalid alias. Implement a supported verified first-email enrollment path before release. Verify that automatic confirmation never treats a supplied contact as verified. Check proxy IP rate limits and session expiration policies.
4. Use disposable staging users for registration, duplicate, failed login, session restoration, logout, both recovery channels, method removal, password reset, cross-user isolation, suspension and role changes. Exercise real OpenRouter calls and model updates. Verify all deep links on Vercel Preview, not only the local fixture. Merge by reviewed PR only after these gates pass; monitor Vercel production build, smoke test live and roll back both server and frontend together if needed.

Local: Node 22, `npm run build`, `pnpm exec tsc --noEmit`, `node --experimental-strip-types --test tests/routes.test.mjs`, `deno check --node-modules-dir=none --no-lock supabase/functions/server/index.tsx`. Optional isolated tests require @electric-sql/pglite and playwright-core with /usr/bin/chromium: `node tests/database.mjs`, `node tests/browser.mjs`. These use a minimal Auth schema and intercepted static build with demo data, not deployed services.

## River 01 examination rollout

Apply `supabase/migrations/003_exam_sessions.sql` after 001 and 002 on staging, then redeploy the existing `make-server-15330f1a` function including the nested `exam` modules. Deploy the frontend and all five MP3 files together. No extra credentials for playback; assessment and follow-ups use the existing server-side OpenRouter configuration. Test with two separate Supabase accounts before release. Verify cross-account denial, conflicting revisions, network recovery, track changes, microphone permissions, real submissions and quota/provider errors.

Run `node --experimental-strip-types --test tests/*.test.mjs`, build, then `node --experimental-strip-types tests/exam-browser.mjs`. Browser tests use intercepted local responses, not hosted services. The bank is original practice material; review questions, thresholds and audio with an IELTS specialist before publication. Audio was synthesized offline with Kokoro-82M v1.0 (af_heart, bm_george, bf_emma, am_michael) from `exam/scripts.ts`. Four tracks comprise about 15:20 of audio in a 30-minute working window. Timed playback is restricted in the UI; files are not DRM protected. Keep the river-1 template immutable for existing attempts. New versions need a new template ID and matching loader before content changes.

Server deadlines are enforced on requests, including resume. Expired sessions without a connected browser are finalized on next access, not by a scheduled worker. Only responses received before expiry count. Browser recording is temporary; download before navigating. The transcript is saved, not the recording. No pronunciation, Speaking band or combined score is issued from text alone.

## Production setup checklist (account creation, AI, exams)

Vercel serves only the static frontend and needs **no environment variables**. The frontend calls the Supabase Edge Function `make-server-15330f1a` at the project in `utils/supabase/info.tsx`. The anon key there is public by design. Everything privileged lives in Supabase.

1. **Set up the database.** In the Supabase SQL editor for that project, run `supabase/setup.sql` once. It is one transaction, safe to re-run, never deletes data, and equals migrations 001–004 (verified by `node tests/setup-sql.mjs`). If you prefer separate files, run `002`, `003`, `004` in order instead, but not both. Without them every account, exam, AI and guest request fails, because each begins with the `ielts_allow` rate-limit function. Do not reset the database.
2. **Redeploy the Edge Function** from Make settings so the latest server code (including sibling modules) is live. Edge Function secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are supplied by Supabase. Add `OPENROUTER_API_KEY` for AI features and optionally `OPENROUTER_MODEL`. Never put these in Vercel or any `VITE_` variable.
3. **Verify** with `curl -H "apikey: <anon key>" -H "Authorization: Bearer <anon key>" https://<project>.supabase.co/functions/v1/make-server-15330f1a/ready`. Expect `"accounts": true`, `"migrations": "applied"` and `"ai": true`. It returns booleans only. A `false` names the missing secret or table.
4. **Auth settings** (Supabase dashboard → Authentication): set Site URL to the Vercel production domain and add that domain plus preview domains to Redirect URLs. Keep email sign-ups enabled. Accounts use internal `@login.invalid` addresses, so confirmation emails are not used. Recovery codes need working SMTP or SMS and a recovery template that contains `{{ .Token }}`.
5. Test registration, sign-out, sign-in, password recovery, a guest AI request and one exam on the Vercel URL.

Error codes the app now reports: `DB_SETUP` (migrations missing), `SERVER_CONFIG` (a secret is missing; the function log names the variable), `BOOT_ERROR` (function failed to start; check Edge Function logs), `REG_FAILED` (Auth rejected a valid signup; the log has status and code only).

## Google sign-in (Supabase Auth, PKCE)

Flow: the browser starts Google OAuth through Supabase (`/auth/v1/authorize`), Google returns to Supabase, Supabase returns to `<your site>/auth/callback?code=…`, the browser exchanges the code (PKCE, public anon key only), then sends the resulting access token to the Edge Function `account` operation `oauth`. The function verifies it with Supabase Auth, requires a Google identity with a verified email, and issues the same opaque session handle used by username sign-in. The temporary OAuth data is then removed from the browser. No Google secret ever reaches the frontend or Vercel.

Required configuration (cannot be done from the repository):

1. **Google Cloud Console** → APIs & Services → Credentials → Create OAuth client ID → *Web application*.
   - Authorized redirect URI: `https://xsxheifxaunbjvbwybio.supabase.co/auth/v1/callback` (this is the Supabase callback, not the app).
   - Authorized JavaScript origins (optional for this flow): each site origin below.
   - OAuth consent screen: scopes `openid`, `email`, `profile`. While the app is in *Testing*, add testers; publish it for the public.
2. **Supabase** → Authentication → Providers → Google: enable, paste the Client ID and Client Secret, save.
3. **Supabase** → Authentication → URL Configuration:
   - Site URL: your production origin, e.g. `https://<your-domain>`.
   - Redirect URLs (exact callback path, one per origin):
     - `https://<your-domain>/auth/callback` (and any custom domain)
     - `https://*-<your-vercel-team>.vercel.app/auth/callback` for preview deployments
     - `http://localhost:8443/auth/callback` for local development (default port in `vite.config.ts`)
     - the Make preview origin, copied from the preview's address bar, plus `/auth/callback`
4. Run `supabase/setup.sql` again (or `supabase/migrations/005_oauth_profiles.sql`). It is safe to repeat and lets Google users, who have no reserved username, receive a profile.
5. Redeploy the Edge Function from Make settings so the `oauth` operation is live.

Notes: Google accounts whose verified email matches an existing account's verified recovery email are linked to that account by Supabase, not duplicated. Username-and-password accounts use internal `@login.invalid` addresses and cannot collide with a Google email. The Google picture and name are kept in the Auth user's metadata and returned in the profile (`avatar`, `google`); the app's photo component deliberately only displays local uploads.
