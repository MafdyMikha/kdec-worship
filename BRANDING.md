# KDEC Worship — branding, motion and musical identity

## Official mark

All brand surfaces use the official Kasr El Dobara Evangelical Church logo in the repository, `src/assets/kdec-logo.jpg`. It is 900×900 px with SHA-256 `117deb4dc21bf997b13c254f65044e99c595caae7f7266c0ea430ad7fb53d097`.

The mark's geometry is never redrawn, traced, distorted or restyled. `scripts/generate-official-brand-assets.py` (Pillow) works from the original pixels:

- **Transparent marks.** The ink is extracted as an alpha channel from the original pixels (the mark is a single colour on white). It is then filled with the official blue `rgb(7,95,143)` for light surfaces, or with white for the navy surfaces. Re-applying the one official colour also removes the JPEG's soft, noisy edges.
- **Tower.** The part of the mark above the Arabic wordmark, cropped where the original has an empty row. It is used where the wordmark would be too small to read: the collapsed sidebar, the mobile header, the lockups and the favicon.
- **Plate files.** The original pixels on their own white ground, for print, QR cards, PDFs and the offline page.
- **App icons.** The white mark on a softly lit Dobara-blue tile.

Re-run it after replacing the source with a higher-resolution official file:

```bash
python3 scripts/generate-official-brand-assets.py
```

| Output | Use |
|---|---|
| `public/brand/kdec-mark-{blue,white}-{240,480,960}.webp` | Full mark: sign-in, password recovery, loaders, QR modal |
| `public/brand/kdec-tower-{blue,white}-{96,192,384}.webp` | Tower: sidebar, mobile header, lockups |
| `public/brand/kdec-official-mark-{160,320,640}.{png,webp}` | Original-on-white plate: QR card, PDF, offline page, service-worker cache |
| `public/icons/kdec-official-v7-{192,512,apple-180}.png` | Manifest and Apple touch icons (white mark on Dobara blue) |
| `public/icons/kdec-official-v7-maskable-512.png` | Maskable icon; the mark stays inside the 80% safe zone |
| `public/icons/kdec-official-v7-favicon.png` | Rounded favicon with the tower |
| `public/favicon.png`, `favicon.svg`, `app-icon-*.png`, `apple-touch-icon.png` | Legacy URLs, regenerated from the same source |

`BrandLogo` picks the colour from the surface. With `surface="auto"` (used everywhere in the app) it shows blue in the light theme and white in the dark theme; `surface="dark"` always shows white and is kept for dark-only surfaces. The text "KDEC Worship" is set beside the tower (`variant="lockup"`); it is not part of the logo.

> **Provenance flag:** `kdec.net` was not reachable from the build environment, so this file could not be checked against the church's published logo. Confirm it is the current official artwork before production approval. The generator script reproduces every output from a replacement file.

## Visual direction

The interface is quiet and editorial, so the church's mark and the team's work carry the identity:

- Flat surfaces separated by 1px rules, not shadows, gradients or glows.
- One accent colour, the Dobara blue. Status colours (confirmed, pending, declined, event types) keep their meaning but are never decoration.
- One type family for both scripts, set in sentence case. No all-caps labels and no display serif.
- Two radii: 8px for controls, 12px for panels. Tabs are underlined text, not pills.
- Motion answers what a person does. The page does not animate on its own, apart from the loader's progress line.

The dashboard opens with the member's next assignment set like a line in a service sheet: the date, then the service, time, role and status, then the one action that matters.

## Palette

The official blue is sampled from the mark (`rgb(7,95,143)`). Tokens live as CSS variables in `src/index.css`. Tailwind's `indigo` and `brand` scales map to the same blue so older utilities follow it.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--accent` / `--k-blue` | `#075f8f` | `#79b8de` | Primary actions, links, current navigation, the date on the dashboard |
| `--accent-soft` | `#e9f2f8` | `#16303f` | Current navigation item, avatars, confirmed status |
| `--bg-page` | `#f5f6f7` | `#101619` | Page |
| `--bg-card` | `#ffffff` | `#161d22` | Panels, sidebar, mobile bar |
| `--border` | `#e1e5e8` | `#27323a` | Rules and panel edges |
| `--text-p` | `#1a2630` | `#e8edf0` | Text |
| `--text-s` | `#4f5d67` | `#a9b6bf` | Secondary text |

`--k-nave`, `--k-candle` and `--brand-sand` remain as aliases of the values above so older selectors resolve to the new palette.

Type:

| Use | Family |
|---|---|
| English text and headings | IBM Plex Sans (400, 500, 600) |
| Arabic text and headings | IBM Plex Sans Arabic (400, 500, 600) |
| Song keys | IBM Plex Mono (500) |

Headings use weight 600 with slightly tightened tracking in English and normal tracking in Arabic. Numbers in tables and statistics are tabular.

## Motion system (`src/motion/`)

- **Levels:** `full`, `reduced` and `minimal`.
  - The preference is stored in localStorage `kdec_motion` and applied as `html[data-motion]` by `public/theme-init.js` before first paint.
  - Members choose Automatic, Full, Reduced or Minimal in **Settings → Appearance & readability**.
  - The OS *reduce motion* setting caps the level at Reduced.
- **Tokens:** `src/motion/tokens.js` holds durations, easings, stagger and parallax limits, and icon intensities by context. `src/styles/motion.css` mirrors them as CSS variables.
- **Primitives:**
  - `<Reveal>` reveals a block once, with an optional capped stagger.
  - `<CountUp>` animates a number; screen readers get the final value.
  - `useParallax` is transform-only, rAF-throttled and limited to full motion.
  - `useInView` is an IntersectionObserver hook with cleanup.
- **Rules:**
  - Only `transform` and `opacity` are animated.
  - Nothing hijacks scrolling, and content is never hidden when observers are unavailable.
  - Looping animations run only while on screen.
  - No animation library was added.

## Musical identity (`src/lib/musicalIdentity.js`, `src/components/identity/`)

`resolveIdentity(role)` maps role data to one of 28 identities. It reads `worship_roles` name, slug and category, legacy role strings, and Arabic names. Examples include keyboard, piano, the guitars, drums, percussion, violin, sax, the voice parts, worship leader, choir, sound, projection and camera.

Nothing is hard-coded per person. `identityForPerson()` returns the primary role followed by the secondary roles.

The glyph family uses a 64-unit grid with 2.2 stroke. Each glyph has its own role animation, such as keys pressing, strings vibrating, sticks striking or faders moving. How much it animates depends on context:

| Context | Animation |
|---|---|
| Profile and other `intensity="full"` uses | Loops while on screen |
| Card, stage seat | Plays on hover or focus |
| Lists, inline | Static |

`TeamStage` shows the people serving at a service as an illustrative stage plan on a plain panel: back line, instruments, then vocals with the leader in the centre, and a separate production booth. A list view is also available, and the choice is remembered in `kdec_team_view`. It is labelled as not being an approved stage plot.

## Data and security

The redesign adds no migration and changes no RLS policy, route or store action.

- Profile photos use the existing `profiles.avatar_url` column. There is still no upload interface.
- The QR card embeds the logo only as a validated PNG data URL; anything else is dropped.
- The CSP is unchanged.
- Fonts load from Google Fonts, which the existing `style-src`/`font-src` policy already allows.
