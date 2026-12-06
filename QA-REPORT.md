# QA & Security Report: KDEC Worship Platform

**Date:** 2026-12-06  **Branch:** `qc/security-hardening`  **Phase:** 1 (audit only, no code changes yet)

## Checks run

| Check | Result |
|---|---|
| `npm run lint` (ESLint 9) | ✅ 0 errors, 0 warnings |
| `npm test` (Node built-in test runner) | ✅ 170 / 170 passing |
| `npm run build` (Vite 8) | ✅ builds cleanly, route-level lazy loading in place |
| `npm audit` | ❌ 13 advisories: 1 critical, 8 high, 4 moderate. Only `react-router` ships to browsers; the rest are build/dev tools |
| Secret scan: working tree + all 55 commits in git history | ✅ no Supabase service-role/secret keys, JWTs, VAPID private keys, tokens or passwords found |
| `.env` in `.gitignore` | ✅ `.env` and `.env.*` ignored; only `.env.example` files are committed |
| RLS coverage, from `supabase-schema-FULL.sql` | ✅ RLS enabled on all 50 tables |
| Policy + database-function review | ⚠️ 2 High findings (H1, H2) |

**Not run:** axe accessibility scan, Lighthouse, end-to-end browser tests (none are set up yet; planned for Phase 3). **The live database was not inspected.** You asked me not to touch it, and the Supabase connector was also offline. Every database finding comes from the SQL files in the repo. Phase 3 will include a read-only query you can run to confirm the live database matches.

**Facts that differ from the brief:**
- The project runs **React 19.2 and Vite 8.2**, not React 18 / Vite 5.
- **Vite, Tailwind, PostCSS, Autoprefixer and `@vitejs/plugin-react` are currently in `devDependencies`**, not `dependencies`. I have not moved anything. See Question 1 at the end.

---

## 🔴 Critical

None found.

## 🟠 High

### H1. Anyone with the public app key can read and tamper with the push-notification queue
- **Where:** `supabase-schema-FULL.sql:3064` (`claim_push_jobs`), `:3081` (`prepare_push_delivery`), `:3096` (`finish_push_job`), `:2951` (`push_enqueue`), plus `push_queue_reminders`, `push_job_allowed`, `push_occurrence`, `push_service_recipient`; grant at `:3127`
- **Plain language:** These database functions are meant only for the server's notification sender. They were granted to the server role, but the access every function gets by default was never removed. Anyone who opens the website can therefore call them from the browser console, even without signing in. They could:
  - read other members' device push addresses and encryption keys,
  - mark everyone's notifications as delivered so they never arrive,
  - switch off every member's push subscription,
  - queue unwanted notifications to every member.
- **Fix:** a migration that removes execute access from `public`, `anon` and `authenticated` on these functions and keeps it only for `service_role`. The app itself never calls them; only the Edge Function does, using the server key. No visible change for users.

### H2. Admins (or any role allowed to manage invitations) can bypass the "only a Super Admin can invite an Admin" rule
- **Where:** `supabase-schema-FULL.sql:3770` (policy `Authorized users can manage invitations … for all`); the rule lives only in `admin_create_invitation` (`:3955`); sign-up grants the invitation's access level at `:3727`
- **Plain language:** The invite screen goes through a safe function that blocks non-Super-Admins from creating Admin invites. However, the `invitations` table also accepts direct inserts and edits from anyone holding `invitations.manage`. Such a user could insert a row, or edit a pending one, with `access_level = 'admin'`, sign up with a second email, and become an Admin. They could also choose a weak code or extend an invite's expiry indefinitely. If a Super Admin ever gives `invitations.manage` to Leaders, this becomes a Leader-to-Admin escalation.
- **Fix:** a migration that changes the table policy to **read-only**, so all changes go through the existing `admin_create_invitation`, `admin_cancel_invitation` and `admin_renew_invitation` functions. It also makes `admin_create_invitation` reject codes shorter than 32 hex characters. The app already writes only through those functions, so there is no visible change.

### H3. Vulnerable dependencies (`npm audit`: 1 critical, 8 high)
- **Where:** `package.json`, `package-lock.json`
- **Plain language:** `react-router-dom` 7.18.2 ships to users and has six known advisories. Most of them affect server rendering, which this app does not use, but the route-matching slowdown (ReDoS) does apply. The others are build tools (Vite dev server, `cross-spawn` on Windows, `ws`, `brace-expansion`, `js-yaml`, etc.). Three of those are pinned to vulnerable versions by the `overrides` block.
- **Fix:** update within the current major versions (`npm audit fix`) and raise the `overrides` pins for `ws`, `brace-expansion` and `js-yaml`. No major upgrades. Re-run lint, tests and build afterwards.

## 🟡 Medium

### M1. Many other database functions are callable by signed-out visitors
- **Where:** roughly 70 `security definer` functions in `supabase-schema-FULL.sql`. Examples: `refresh_profile_role_snapshot`, `refresh_invitation_role_snapshot`, `refresh_song_usage`, `deactivate_cancelled_service_attendance`, `sync_assignment_role_snapshot`, all `admin_*` and `ministry_*` functions
- **Plain language:** The migrations ran `revoke … from public`. On Supabase that does not remove the separate default grant to signed-out (`anon`) users. The functions I read do check permissions internally, so I found no exploit, but nothing beyond the internal check stops a visitor from calling them.
- **Fix:** a migration that revokes `anon` execute on every app function except `validate_invitation`, which the sign-up page needs. Internal-only helpers are also revoked from `authenticated`.

### M2. A photo of the attendance QR code can be shared to check in from home
- **Where:** `supabase-schema-FULL.sql:5673-5690` (`resolve_attendance_code`); the time-window check is at `:5689`
- **Plain language:** Check-in is safe against tampering: it is tied to the signed-in member, and you cannot check someone else in or check in twice. But each day's code stays the same from **midnight** until 6 hours after the event ends. A member can send a screenshot to an absent friend, who can then check themselves in. The app's own QR card already says "Scanning alone does not prove physical presence."
- **Proposed fix (needs your decision, see Question 2):** (a) narrow the window to about 60 minutes before the start until the end, and/or (b) show a rotating code on the leader's screen that changes every 30–60 seconds, so screenshots expire quickly.

### M3. No error boundary: any crash shows a blank white screen
- **Where:** `src/main.jsx:14`, `src/App.jsx`
- **Plain language:** If any page hits an unexpected error, the whole app goes blank with no message and no way back.
- **Fix:** a top-level bilingual (EN/AR, RTL-aware) "Something went wrong / Reload" screen.

### M4. WhatsApp links break for numbers saved in local Egyptian format (`01…`)
- **Where:** `src/store/useStore.jsx:27-31` (`buildWhatsAppUrl`, used by `src/components/WhatsAppNotify.jsx:36`), `src/pages/Invitations.jsx:49-50`. The bulk page (`src/pages/WhatsAppBulk.jsx:15`) does it correctly.
- **Plain language:** Single-person service notifications and invitation messages open `wa.me/01012345678`, which WhatsApp rejects. The bulk sender converts the number to `201012345678`; the other two screens don't.
- **Fix:** one shared, tested phone normalizer used by all three screens.

### M5. Weak minimum password length (6 characters)
- **Where:** `src/store/useStore.jsx:730`, `src/pages/Login.jsx:69,271,285`, `src/pages/ResetPassword.jsx:21,72,87`
- **Fix:** require 8 or more characters in the app for new and reset passwords. Existing passwords keep working. You also set the same minimum and turn on "leaked password protection" in Supabase Auth (manual step). See Question 3.

### M6. Missing database limits on user-entered text
- **Where:** `supabase-schema-FULL.sql:3938-3941` (announcements: only "not blank"), events title (`:3937`), `profiles` table (`:12`): name, phone, whatsapp and notes have no length or format check
- **Plain language:** The forms limit input, but someone calling the database directly could save megabytes of text in an announcement, or junk in their own phone number.
- **Fix:** a migration adding length checks (and a simple phone-character check), created as `NOT VALID` so existing rows can never block it.

### M7. No automatic checks on GitHub
- **Where:** there is no `.github/workflows` folder
- **Plain language:** Lint, tests, build and the secret scan only run when someone remembers to run them.
- **Fix:** a GitHub Actions workflow (lint, test, build, audit, gitleaks). After that you'll see a ✅ or ❌ next to every commit in GitHub.

## 🔵 Low (listed only; fixed only where trivial)

| # | Where | Issue | Proposed fix |
|---|---|---|---|
| L1 | `.DS_Store` | macOS metadata file is committed (already in `.gitignore`) | Remove it from git (trivial) |
| L2 | `MIGRATION_youth_meeting_calendar.sql` | File contains only `addadd`; running it would error | Delete it or add a comment (trivial; will ask) |
| L3 | `src/assets/react.svg`, `vite.svg`, `hero.png` | Unused leftover template files | Delete them (trivial). `kdec-logo.jpg` is also unused, but I will **not** touch anything logo-related |
| L4 | `src/lib/songImport.js:293-300` | Transposing `Cb`/`Fb`/`E#`/`B#` leaves them unchanged; non-integer or below −120 semitones gives `"undefined"`. The UI limits the range to ±6, so users can't hit this today | Defensive normalization plus tests |
| L5 | `profiles` / trigger at `:3691` | A member can change the contact `email` on their own profile row via the console (does not affect login) | Add `email` to the protected fields, or sync it from the login email |
| L6 | `src/store/useStore.jsx:693` | If loading the permission matrix fails, the error is ignored and the UI falls back to default buttons (the database still enforces access) | Handle the error |
| L7 | Many store actions | Raw Supabase error text (English, sometimes technical) is shown to users | Map errors to friendly bilingual messages |
| L8 | `profiles` insert policy | Privileged fields are only guarded on UPDATE, not INSERT. Only reachable if a login exists without a profile | Extend the trigger to INSERT |
| L9 | ~20 places | Array index used as React `key` | Use stable IDs |
| L10 | `src/store/useStore.jsx` (1,847 lines) | Very large file, hard to maintain | Split it up later |
| L11 | Supabase Auth | Anyone can create an (inactive, powerless) account without an invite, which is a spam vector | Enable CAPTCHA / rate limits in Supabase (manual) |
| L12 | `vercel.json` | CSP allows `'unsafe-inline'` styles (needed by React inline styles; acceptable). `Cross-Origin-Opener-Policy` is missing | Add `Cross-Origin-Opener-Policy: same-origin-allow-popups` |

---

## ✅ Verified as already secure (no change needed)

- **RLS on every table** (50/50). Signed-out visitors can read nothing. Ordinary members **cannot** read other members' profiles or phone numbers (the member directory function omits them), reports, evaluations, ratings, audit logs, other people's excuses or attendance, or admin settings.
- **Roles are enforced in the database**, not just by hidden buttons. A trigger blocks members from changing their own role, admin flag, access level or status (`:3691`). `admin_update_user` stops non-Super-Admins from creating or demoting admins and protects the last Super Admin.
- **Invitations:** 128-bit cryptographically random codes. Each is bound to one email, single-use, expires after 7 days, and is redeemed atomically when the account is created. Codes can't be enumerated: the check requires both code and email.
- **QR attendance:** 256-bit random tokens per occurrence. Revocable and rotatable. The server checks active membership, time window, capacity and duplicates. Check-in is tied to the signed-in user, so editing the request cannot check in someone else.
- **Secrets:** no service-role key in code or history. The build refuses to bundle a secret key or a `VITE_*SERVICE_ROLE/VAPID_PRIVATE` variable. The push Edge Function requires a dedicated secret.
- **XSS:** no `dangerouslySetInnerHTML` anywhere. Chords, lyrics, announcements and event text render as plain React text. The printable schedule and QR card escape every value. Rehearsal links only allow `http(s)`.
- **WhatsApp:** no API key exists. It uses `wa.me` click-to-chat links that open the sender's own WhatsApp, and the page requires `users.view`.
- **Auth:** fails closed on a missing or inactive profile. Logout clears app state. Password reset redirects to the app's own origin. The service worker never caches app data.
- **Security headers** already in `vercel.json`: CSP (allows exactly Supabase and Google Fonts), HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- **i18n:** `<html lang/dir>` switches with the language.

---

## Phase 2 plan (after your "go"): one fix per commit

1. `supabase/migrations/<ts>_lock_push_dispatch_functions.sql` (H1)
2. `supabase/migrations/<ts>_invitations_rpc_only.sql` (H2)
3. Dependency updates within current majors + overrides bump (H3)
4. `supabase/migrations/<ts>_revoke_anon_function_execute.sql` (M1)
5. Error boundary (M3)
6. Shared WhatsApp phone normalizer + tests (M4)
7. Password minimum 8 (M5, if approved)
8. `supabase/migrations/<ts>_text_length_constraints.sql` (M6)
9. GitHub Actions CI (M7)
10. Vitest + React Testing Library setup, with tests for transposition (mixed AR/EN, B→C, E→F, edge cases), permission helpers, and invitation/QR token validation. `npm test` will run **both** the existing 170 Node tests and the new Vitest tests.
11. Trivial Lows (L1, L3, L4, L12)
12. QR hardening (M2), only in the form you approve

## Questions for you before Phase 2

1. **Build tooling location:** you said Vite/Tailwind/PostCSS were moved to `dependencies` for Vercel, but on `main` they are in `devDependencies`. Should I move them to `dependencies` now? It's harmless and matches your intent.
2. **QR codes (M2):** OK to (a) narrow the valid window to 60 minutes before the start until the end, and/or (b) add a code that rotates every ~60 seconds on the leader's screen? Both change what leaders and members experience.
3. **Passwords (M5):** OK to require at least 8 characters for new and reset passwords?
