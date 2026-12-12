// Official Kasr El Dobara Evangelical Church mark.
// Source of truth: src/assets/kdec-logo.jpg. Every file below is produced from
// those original pixels by scripts/generate-official-brand-assets.py; the
// mark's geometry is never traced, redrawn or restyled.

const set = (name, tone, sizes) => sizes.map(([w, h]) => `/brand/kdec-${name}-${tone}-${h}.webp ${w}w`).join(', ')

const FULL_SIZES = [[152, 240], [303, 480], [607, 960]]
const TOWER_SIZES = [[76, 96], [152, 192], [304, 384]]

/** Transparent artwork: official blue for light surfaces, white for dark ones. */
export const KDEC_MARKS = {
  // The complete mark: tower, Arabic wordmark and base rule.
  full: {
    width: 1716, height: 2716,
    blue: { src: '/brand/kdec-mark-blue-480.webp', srcSet: set('mark', 'blue', FULL_SIZES) },
    white: { src: '/brand/kdec-mark-white-480.webp', srcSet: set('mark', 'white', FULL_SIZES) },
  },
  // The tower alone, for sizes too small for the wordmark to be read.
  tower: {
    width: 1712, height: 2160,
    blue: { src: '/brand/kdec-tower-blue-192.webp', srcSet: set('tower', 'blue', TOWER_SIZES) },
    white: { src: '/brand/kdec-tower-white-192.webp', srcSet: set('tower', 'white', TOWER_SIZES) },
  },
}

/** The original artwork on its own white ground, for print, QR cards and PDFs. */
export const KDEC_OFFICIAL_MARK = {
  src: '/brand/kdec-official-mark-320.webp',
  srcSet: '/brand/kdec-official-mark-160.webp 160w, /brand/kdec-official-mark-320.webp 320w, /brand/kdec-official-mark-640.webp 640w',
  png: '/brand/kdec-official-mark-320.png',
  width: 501,
  height: 751,
}
export const KDEC_LOGO_PNG = KDEC_OFFICIAL_MARK.png
