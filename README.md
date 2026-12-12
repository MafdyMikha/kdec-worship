# KDEC Worship Platform

KDEC Worship is a bilingual Arabic/English worship-team planning application for Kasr El Doubara Evangelical Church. It supports team profiles and invitations, songs, services, setlists, assignments, schedules, announcements, reports, and member responses.

The application has two data modes:

- **Supabase mode** persists the implemented core planning data and is the intended production configuration.
- **Demo mode** stores seeded core data in the current browser. Use it for evaluation only, never with production data.

With the current schema/migration applied, attendance, events/RSVPs, organization settings, setlist content blocks, excuses, and substitute requests are end-to-end Supabase workflows. Their database triggers and RPCs enforce QR isolation, request identity, workflow transitions, limits, and cross-table updates. The Settings export is a client-readable operational export, not a replacement for a managed PostgreSQL backup.

## Requirements

- Node.js 22.12+ or 24.x (20.19+ still builds the app; the Vitest test runner needs 22.12+). Node 25 and later are not listed in `engines`, so Vercel stays on Node 24 instead of moving to each new major version.
- npm 10 or newer
- A Supabase project for persistent or production use

## Run locally

Install dependencies and start Vite:

```bash
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

The application now defaults to live mode in development and production. Copy `.env.example` to `.env.local`, replace both placeholders, and keep `VITE_DEMO_MODE=false`. Missing or placeholder credentials show a configuration error instead of loading demo data.

Demo mode is available only when deliberately enabled for local development with `VITE_DEMO_MODE=true` and no live credentials. A production build can never enter demo mode.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run all unit tests: Node's built-in tests in `test/` and Vitest + React Testing Library tests in `src/**/*.test.js(x)` |
| `npm run test:node` / `npm run test:unit` | Run only one of the two suites |
| `npm run test:watch` | Re-run Vitest tests on every change |
| `npm run lint` | Run ESLint across the repository |
| `npm run build` | Create the production bundle in `dist/` |
| `npm run preview` | Preview the production bundle locally |
| `npm audit` | Check the complete dependency tree for known advisories |

Run tests, lint, and the production build before handing off a change. GitHub Actions (`.github/workflows/ci.yml`) runs the same checks, `npm audit`, a gitleaks secret scan and the database security check below on every push.

`node scripts/security-sql-check.mjs` loads the full schema into a throwaway local PostgreSQL database (set the usual `PGHOST`/`PGUSER`/`PGPASSWORD` variables) and verifies RLS, signed-out access, invitation and profile privilege rules, and the QR check-in window. Never point it at Supabase.

## Backend setup

Follow [SUPABASE-SETUP.md](./SUPABASE-SETUP.md). The checked-in `.env.example` contains public client variable names only. Never add a Supabase service-role key or any other secret to a Vite environment variable: every `VITE_*` value is shipped to the browser.

## Persistence coverage

Supabase mode currently loads and writes:

- profiles and multi-role membership;
- centrally managed worship roles, role categories, primary-role assignments, explicit system access levels, and admin audit history;
- invitations;
- songs, multilingual lyrics, manual Pro Chords, private chart versions, and bulk-import history;
- canonical calendar events (all five types), Cairo end dates/times, locations and explicit recurrence;
- setlist song rows;
- service-team assignments and response status;
- announcements;
- practice data stored with services;
- events and per-member RSVP responses;
- attendance sessions, occurrence-aware records, check-in/out RPCs, and organization attendance thresholds;
- organization settings;
- setlist note/prayer/reading/break blocks;
- excuse and substitute request creation, review, cancellation, and resolution.
- quarterly publication, persistent in-app schedule notifications, member responses, private replacement proposals/approvals, and decision history (requires `MIGRATION_quarterly_scheduling.sql`).

Explicit local demo mode persists its browser-only datasets in `localStorage`. Clearing site data resets that isolated evaluation state; production builds cannot enable it.

## Project structure

```text
src/App.jsx                 application gates and routes
src/pages/                  page-level UI
src/components/             shared layout and UI components
src/store/useStore.jsx      auth, normalization, persistence, and actions
src/lib/permissions.js      shared client permission helpers
src/lib/runtimeConfig.js    fail-closed live/demo environment validation
src/lib/supabase.js         Supabase client creation
src/lib/recurrence.js       tested recurrence generation
src/lib/attendance.js       timezone-safe occurrence and attendance-timing helpers
supabase-schema-FULL.sql    fresh-project base schema and RLS (already includes supabase/migrations)
supabase/migrations/        security-hardening migrations, apply in filename order (see QA-REPORT.md)
MIGRATION_dynamic_roles_admin.sql dynamic role/access/admin-control upgrade for existing projects
MIGRATION_qa_hardening.sql  private member directory, validation, and attendance-expiry hardening
MIGRATION_security_data_integrity.sql current rerunnable upgrade migration
MIGRATION_attendance_session_timing.sql small upgrade for already-migrated live databases
MIGRATION_song_bulk_management.sql lyrics, Pro Chords, private chart storage, and audited bulk imports
MIGRATION_quarterly_scheduling.sql quarterly schedule publication, replacement approval, notifications and RLS
MIGRATION_unified_calendar.sql canonical event fields, silent drafts and unified publication
MIGRATION_calendar_cleanup.sql one-time backed-up archive of active non-Youth events
MIGRATION_function_grants_lockdown.sql apply last: closes signed-out access to privileged functions
MIGRATION_multi_role.sql    superseded legacy migration; do not combine
scripts/check-browser-env.mjs blocks server secrets before bundling
test/                       Node unit tests and SQL test fixtures
src/**/*.test.js(x)         Vitest + React Testing Library tests
```

The UI uses camelCase objects while Supabase columns use snake_case. Normalize at the data boundary and surface backend errors before showing success.

### Visual design

The interface uses the official Kasr El Dobara mark in a quiet, editorial layout: flat surfaces divided by thin rules, the Dobara blue as the only accent, and IBM Plex Sans with IBM Plex Sans Arabic in sentence case. Tokens live in `src/index.css` and `tailwind.config.js`; the shared visual layer is `src/styles/kdec.css`. The dashboard opens with the member's next assignment. The motion system (`src/motion/`) supports Full, Reduced and Minimal levels and respects the device's reduced-motion setting. Role-driven musical identity icons and the illustrative team stage live in `src/components/identity/`. See [BRANDING.md](BRANDING.md). Light/dark themes, Arabic RTL and mobile navigation remain supported.

Dashboard and member-home summaries use the current service and assignment data. Rehearsal reminders are derived from saved service practice details; they do not send notifications. Service planning keeps the existing editable setlist and team workflows, with a desktop team summary beside the setlist and stacked sections on mobile. The redesign does not change database permissions or add a backend dependency.

## Deployment

Use `npm run build` and publish `dist/`. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the hosting provider, then add the deployed origin and password-recovery URL to Supabase Auth redirect settings.

`vercel.json` includes the required single-page-app rewrite. Other static hosts must also route unknown application paths to `index.html` so direct links such as `/services/:id` and `/reset-password` work.

## Security notes

- Row Level Security is the real authorization boundary; client route guards are user experience only.
- Keep profile authorization fields and invitation redemption protected by database policies/triggers.
- Use only the public anonymous key in the browser.
- The predev/prebuild guard rejects Supabase secret/service-role keys before Vite can bundle them.
- Deactivate access at both the application and policy layers.
- Review `npm audit` before releases; the checked-in dependency tree currently audits clean.
- Database functions are not executable by signed-out visitors except `validate_invitation`; a new function that must be public needs an explicit `grant execute ... to anon` in its migration.
- Invitations are created, cancelled and renewed only through the `admin_*_invitation` functions; the table itself is read-only to the browser.
- Attendance QR check-in is accepted from 60 minutes before an occurrence starts until its scheduled end.
- New and reset passwords need at least 8 characters; set the same minimum in Supabase Auth.

### Calendar-first planning and installable web app

Open **Schedule** to plan a year and quarter directly in the calendar. Date clicks
and **Add event** create silent drafts for Youth Meetings (the default), Services,
General Meetings, House of Prayer Shifts and Conferences. Teams, rehearsals, notes
and explicit recurrence are optional expandable sections. Conferences can span
multiple days; prayer shifts can cross midnight. Scheduling uses Africa/Cairo and
12-hour AM/PM fields. Rehearsals share their parent's persisted service ID.

**Review & publish quarter** retains protected member confirmations/declines,
private weighted replacement proposals, Worship Leader approval, Super Admin-only
leader replacement, notification dedupe and decision history. Members see published
events and can filter **My assignments**; draft saves send no notifications. PDF
export covers the entire quarter and excludes private proposals/contact/reasons.

Apply `MIGRATION_unified_calendar.sql` after the existing quarterly migration.
Then apply the separate one-time `MIGRATION_calendar_cleanup.sql` after reviewing
its candidate manifest and taking a managed backup. It snapshots affected records,
then cancels/archives generated or explicitly reviewed unwanted non-Youth events, preserving linked data. Reruns leave
later manager-created events alone. No weekly meetings are generated automatically.

The HTTPS deployment supports installation through the browser's menu, with
the approved tower logo as its home-screen icon and standalone launch at
`/schedule`. The service worker caches only public offline help; calendar reads
and writes require a connection. Existing Supabase sessions remain persistent.
The application does not show an **Install app** button.
No additional Supabase migration is required for PWA installation.

See [PWA-INSTALLATION.md](./PWA-INSTALLATION.md) for exact deployment and phone
installation steps, older-icon refresh, cache privacy, completed verification and
the remaining deployed/physical-device checks.

See [UNIFIED-CALENDAR.md](./UNIFIED-CALENDAR.md) for the persistence model, exact
migration/deployment order, cleanup scope/recovery, isolated test commands and
live acceptance checks. [QUARTERLY-SCHEDULING.md](./QUARTERLY-SCHEDULING.md) describes
the original protected replacement state machine; unified-calendar guidance takes
precedence for navigation, visibility, timing and event-type requirements.

# Rehearsal preparation

Service rehearsal scheduling is managed through **Prepare this meeting → Has rehearsal**, not a separate Practice tab. Managers can enter the date, time, location, optional HTTP/HTTPS location link, and notes, then save. Details and rehearsal reminders show an **Open location** link. Existing rehearsal attendance metadata is retained when editing or disabling a rehearsal.

These fields use the existing `services.practice` JSON column (`location` and `locationUrl`); no database migration is required. Existing service-update authorization remains unchanged. Deploy the updated frontend, then verify saving and reloading a rehearsal in English and Arabic on desktop and mobile.
# Time display

Clock times use 12-hour display with AM/PM. Shared time fields provide hour, minute, and AM/PM choices independent of device settings. Scheduling values remain in 24-hour `HH:mm` format in storage, so no database migration is needed and attendance calculations are unchanged.
# Rehearsal scheduling rule

An enabled rehearsal must start strictly before its service. Same-day rehearsals are allowed only at an earlier time. Apply `MIGRATION_rehearsal_before_service.sql` in Supabase SQL Editor, then deploy the frontend. The migration leaves existing records untouched; invalid rehearsal schedules must be corrected when their rehearsal/date/time fields are next saved. The fresh-project schema includes the same trigger. No authorization policies are changed.

### Theme-aware logo

The official church mark is shown in the official blue on light surfaces and in white
on dark ones, extracted from the original artwork without redrawing it. Small placements
use the tower alone, and the sidebar and dashboard add the "KDEC Worship" wordmark
beside it. Icons, favicons, offline, QR and PDF assets are generated from
`src/assets/kdec-logo.jpg` by `scripts/generate-official-brand-assets.py`; see
[BRANDING.md](BRANDING.md).

## Web Push notifications

Web Push adds per-device opt-in, account category/language preferences, encrypted
background delivery, and server-scheduled service/rehearsal reminders. Existing
calendar drafts remain silent; publication, assignment, setlist and announcement
writes queue work transactionally. Demo does not register or send real pushes.

Apply `MIGRATION_web_push.sql` **last**, after the existing calendar and
attendance/custom-events migrations, including for fresh installations. Configure
the public VAPID key, server secrets, `push-dispatch` Edge Function and Cron before
enabling live delivery. No infrastructure is deployed by updating the frontend.
See [WEB-PUSH.md](WEB-PUSH.md) for exact setup, permission rules, browser/iPhone
requirements, testing instructions and current verification limitations.

## Ministry insights and evaluations

Customizable musician/vocal/worship-leader profile ratings, additional ministry access roles, audition/newcomer status, guest contributors and private post-service feedback are now available. Reports distinguish assignments, actual attendance, recorded stage appearances and response history, with quarter presets, search, filters and matching exports. Songs support origin years and reusable tags; schedules support validated CSV/XLSX draft imports. Member available-day controls and the calendar's cancelled-events filter were removed while historical records are retained.

For existing installations, apply `MIGRATION_ministry_insights.sql` **last**, after the current custom-attendance/calendar upgrades, before deploying this frontend. New installations use the self-contained current `supabase-schema-FULL.sql` and should not replay older workflow migrations afterward. See [MINISTRY-INSIGHTS.md](./MINISTRY-INSIGHTS.md) for the permission matrix, migration order, calculations, limitations and isolated verification commands.
