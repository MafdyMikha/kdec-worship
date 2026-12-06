# QA & Security Report: KDEC Worship Platform

**Branch:** `qc/security-hardening`  **Audit:** 2026-12-06  **Status:** Phase 3 complete (fixed and verified)

## Final check results

| Check | Before | After |
|---|---|---|
| `npm run lint` | ✅ clean | ✅ clean |
| `npm test` | 170 Node tests | ✅ 170 Node tests + ✅ 87 Vitest/React Testing Library tests (7 files) |
| `npm run build` | ✅ | ✅ (also from a production-only install, as Vercel may do) |
| `npm audit` | ❌ 1 critical, 8 high, 4 moderate | ✅ **0 vulnerabilities** |
| Database security check (`node scripts/security-sql-check.mjs`) | did not exist; fails on the old schema | ✅ passes |
| GitHub Actions CI (lint, tests, build, audit, database check, gitleaks secret scan) | did not exist | ✅ all three jobs green on GitHub |
| Secret scan: code + full git history | ✅ none found | ✅ none found (gitleaks in CI agrees) |
| Browser check (demo mode, 390 px mobile, EN light + AR dark/RTL) | n/a | ✅ no page errors; new limits and messages show correctly in both languages |

**How the database fixes were tested:** the live database was **not** touched. I loaded `supabase-schema-FULL.sql` into a throwaway local PostgreSQL 16 set up with the same roles and default permissions Supabase uses. In it I reproduced each attack, applied the migration, showed the attack now fails, re-ran each migration a second time (they are re-runnable), and checked that normal app flows still work.

**Not done:** an automated axe accessibility scan and Lighthouse. I also could not click through chord transposition in the browser, because the demo data has no song with a chord chart. Its output is instead proven **byte-for-byte unchanged** for 6,450 chords and charts, and it is covered by unit tests.

---

## ⚠️ Correction to the Phase 1 report

**Phase 1 finding "H1: push-notification queue open to anyone" was wrong.** My first scan read the SQL as text and missed a loop (`supabase-schema-FULL.sql:3121`) that already locks those functions. When I tested it in a real database, the push functions were correctly blocked. While testing that, I found a **real** problem of the same kind, now listed as H1 below. Nothing was changed for the push queue itself.

---

## 1. What was fixed

### 🔴 Critical
None found.

### 🟠 High

| # | Issue (plain language) | Fix | Commit |
|---|---|---|---|
| H1 | **Any member, or even a signed-out visitor, could write fake entries into the admin audit log**, and signed-out visitors could call ~35 internal database functions. Cause: Supabase gives signed-out users their own permission on every new function, and earlier migrations only removed the general one. | Signed-out visitors can now call only `validate_invitation` (needed by the sign-up page). Four internal helpers (including the audit-log writer) are no longer callable from the browser. Future functions start closed. Signed-in access to everything the app uses is unchanged. | `af29e63` (migration `…120200_restrict_function_execute.sql`) |
| H2 | **An Admin (or anyone allowed to manage invitations) could create an Admin-level invite by writing to the table directly**, skipping the "only a Super Admin can invite an Admin" rule. Reproduced end-to-end: a 3-character code and a 10-year expiry produced a working Admin account. | The invitations table is now read-only to the browser; all changes go through the existing safe functions. New invite codes must be 32+ random characters. | `69bd280` (migration `…120100_invitations_rpc_only.sql`) |
| H3 | 13 known-vulnerable packages, including `react-router` (runs in users' browsers). | Updated within current major versions; minimum versions raised so they can't slip back. **0 vulnerabilities.** | `3259c17` |

### 🟡 Medium

| # | Issue | Fix | Commit |
|---|---|---|---|
| M2 | A photo of the attendance QR could be used to check in from home: codes worked from midnight until 6 hours after the event. | **As you approved:** check-in now works only from **60 minutes before the start until the scheduled end**. Leaders can still open, print, rotate and revoke the code in advance. | `0fc9a7f` (migration `…120300_attendance_qr_window.sql`) |
| M3 | Any crash showed a blank white page. | Bilingual, RTL-aware, dark-mode "Something went wrong / Try again / Reload" screen. | `a46f5e9` |
| M4 | WhatsApp links broke for numbers saved as `01…` (invitations, single-person notify), and the bulk page broke `0020…` numbers. Numbers typed with **Arabic digits** were lost on all three screens. | One shared, tested phone normalizer used everywhere. | `ba3f2a7` |
| M5 | Passwords could be 6 characters. | **As you approved:** new and reset passwords need 8+ characters (EN/AR messages). Sign-in is unchanged, so existing passwords keep working. | `8986714` |
| M6 | No database length limits on announcements, events and profile text; no phone-character check. | Database triggers plus matching form limits. Values are only checked when changed, so existing rows never block an edit. | `668a5df` (migration `…120400_text_input_limits.sql`) |
| M7 | No automatic checks on GitHub. | GitHub Actions on every push: lint, tests, build, audit, database security check, secret scan. | `028462a`, `c78c4dd` |
| — | Invite and QR tokens weren't format-checked before calling the server. | Early format checks (old 8-character invites still accepted). | `2780243` |
| — | Your Q1: build tools were in `devDependencies`. | Moved Vite, plugin-react, Tailwind, PostCSS and Autoprefixer to `dependencies`, same versions. | `6fbd669` |

### 🔵 Low (fixed because trivial)

| # | Fix | Commit |
|---|---|---|
| L1, L3 | Removed committed `.DS_Store` and three unused template images. **Logo files untouched.** | `e0d4d99` |
| L4 | Transposition now handles `Cb`/`Fb`/`E#`/`B#` and odd shift values (previously printed `undefined`). Existing output is unchanged. | `388c105` |
| L5, L8 | Members can't change the contact email on their profile row, and direct profile inserts can't set admin fields. | `3aa53c3` (migration `…120500_profile_identity_guards.sql`) |
| L12 | Added `Cross-Origin-Opener-Policy` header (pop-ups and WhatsApp still work). | `78ec4d5` |

**Tests added** (Vitest + React Testing Library, `e6a95ce` onward): chord transposition (B→C, E→F, flats/sharps, mixed Arabic/English, round-trips, edge cases), role/permission helpers, invite and QR token validation, QR check-in window (including overnight events), phone normalizer, password and email validation, and the error screen in English and Arabic. The SQL regression suite (`test/sql/security-hardening.sql`) runs in CI.

**Docs updated:** `README.md`, `SUPABASE-SETUP.md`, `ATTENDANCE-CUSTOM-EVENTS.md` (`25e0652`, `0fc9a7f`).

### Re-check of every High finding

| Finding | How it was re-checked | Result |
|---|---|---|
| H1 | SQL suite asserts nothing but `validate_invitation` is callable signed-out, and members get "permission denied" on `log_admin_action`. `verify.sql` re-checks this on your live DB. | ✅ fixed (fails on old schema, passes now) |
| H2 | SQL suite: an Admin's direct insert is denied, Admin→Admin invite via the function is denied, weak codes are denied, Super Admin can still invite an Admin, members see no invitations. | ✅ fixed (fails on old schema, passes now) |
| H3 | `npm audit` after a clean `npm ci` | ✅ 0 vulnerabilities |

---

## 2. What you need to do (step by step)

> The app changes are safe to merge before or after the database steps; nothing breaks either way. But **the security fixes for H1, H2 and the QR window only take effect after step B.**

### A. Back up the database
1. Open **supabase.com** → your project → **Database** → **Backups**.
2. Make sure a recent backup exists (or create one if your plan allows).

### B. Run the SQL files (Supabase → SQL Editor)
For each file below: open it on GitHub (on the `qc/security-hardening` branch) or in your local copy, copy **all** of it, then in Supabase click **SQL Editor** → **New query** → paste → **Run**.

1. **`supabase/checks/preflight.sql`** (read-only check). Every row must show **`ok = true`**. If any row says `false`, **stop and send me a screenshot**: it means an earlier upgrade is missing.
2. **`supabase/migrations/20261206120100_invitations_rpc_only.sql`**
3. **`supabase/migrations/20261206120200_restrict_function_execute.sql`**
4. **`supabase/migrations/20261206120300_attendance_qr_window.sql`**
5. **`supabase/migrations/20261206120400_text_input_limits.sql`**
6. **`supabase/migrations/20261206120500_profile_identity_guards.sql`**
7. **`supabase/checks/verify.sql`** (read-only check). Every row must show **`ok = true`**.

Each migration shows "Success. No rows returned". Running one twice is harmless. If one shows an error, nothing from that file is applied; stop and send me the message.

### C. Supabase Auth settings
1. **Authentication → Providers → Email** (in some dashboard versions this is **Authentication → Policies** or **Password security**):
   - **Minimum password length: 8**
   - **Leaked password protection: On** (if your plan offers it)
   - **Confirm email: On**
2. **Authentication → URL Configuration**: confirm your live site address (e.g. `https://…vercel.app` or your domain) is the **Site URL**, and that `https://<your site>/reset-password` is in **Redirect URLs**.
3. Optional (reduces spam sign-ups): **Authentication → Attack Protection → Enable CAPTCHA**. This needs a hCaptcha/Turnstile key, and the app would need a small change to show the CAPTCHA, so ask me first.

### D. Vercel
No environment variable changes are needed. Just confirm in **Vercel → Project → Settings → Environment Variables** that only `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (and optionally `VITE_VAPID_PUBLIC_KEY`) are set, and that **no** variable contains a `service_role` key.

### E. Review and merge the branch in GitHub Desktop
1. Open **GitHub Desktop** → **Current Repository: kdec-worship** → **Fetch origin**.
2. **Current Branch** → choose **`qc/security-hardening`** to look at the changes (the **History** tab lists every commit with its explanation).
3. On GitHub.com, open the repository → **Actions** tab. The latest run for this branch should show a **green ✓**.
4. To merge: **Branch → Create Pull Request** (this opens GitHub in your browser) → **Create pull request** → wait for the green checks → **Merge pull request** → **Confirm merge**.
5. Back in GitHub Desktop: switch to **main** → **Fetch origin** → **Pull origin**. Vercel deploys `main` automatically.
6. After the deploy, sign in as a normal member and as an admin and spot-check: dashboard, schedule, a song with chords (transpose up/down), switching Arabic/English, dark/light, sending a WhatsApp invite, and a QR check-in during an event.

**Recommended:** on GitHub → **Settings → Branches → Add branch protection rule** for `main` → tick **Require status checks to pass** and select the three CI jobs. This stops anything red from being merged.

### Behaviour changes your team will notice
- **QR check-in** only works from 60 minutes before an event until it ends. Late scans show "This attendance code is not active yet or has expired."
- **New passwords** need at least 8 characters.
- **WhatsApp links** now open the right chat for numbers saved as `01…` or typed with Arabic digits.
- **Very long text** (e.g. announcements over 10,000 characters) and phone numbers with letters are rejected.

---

## 3. Left for later (not fixed)

| # | Item | Why not now / suggestion |
|---|---|---|
| L2 | `MIGRATION_youth_meeting_calendar.sql` contains only `addadd` | Already documented as malformed and excluded in `UNIFIED-CALENDAR.md`; safe to delete whenever you like |
| L6 | If loading the permission list fails, the UI falls back to default buttons | The database still enforces access; add an error message later |
| L7 | Some Supabase error messages are shown raw (English, sometimes technical) | Map to friendly bilingual messages |
| L9 | ~20 lists use the array index as React key | Low risk; tidy up when those components are touched |
| L10 | `src/store/useStore.jsx` is ~1,850 lines | Split into smaller modules in a separate refactor |
| L11 | Anyone can create a powerless, inactive account without an invite | Turn on CAPTCHA (step C.3) |
| New | Old 8-character invite codes that were renewed keep their short code | Cancel and re-send any such pending invite; all new invites use 32-character codes |
| New | Accessibility scan (axe) and Lighthouse not yet automated | Add Playwright + axe tests for login, dashboard and schedule (EN and AR) |
| New | Vitest 5 needs Node 22.12+ (Node 20 reached end-of-life in April 2026) | The app still builds on Node 20.19; only the test runner needs 22. Vitest 4 can't be installed alongside Vite 8.4 due to an npm bug |

---

## Appendix: Phase 1 positives (verified, no change needed)

RLS is on for all 50 tables. Members cannot read others' phone numbers, reports, evaluations or audit logs. A trigger already blocked members from changing their own role or access level. Invitation codes were cryptographically random, bound to one email, single-use and expire after 7 days. QR check-in is tied to the signed-in user and can't check in anyone else. There is no `dangerouslySetInnerHTML` anywhere, and the printable schedule and QR card escape every value. No secret keys appear in code or history, and the build refuses to bundle one. Security headers (CSP, HSTS, X-Frame-Options, etc.) were already present, and `<html lang/dir>` follows the selected language.
