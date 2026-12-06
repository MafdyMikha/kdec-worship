// Official Kasr El Dobara Evangelical Church mark.
// Source of truth: src/assets/kdec-logo.jpg. The files below are crops/resamples
// of those original pixels on the logo's own white ground (see
// scripts/generate-official-brand-assets.py). Never trace, recolour or filter them.
export const KDEC_OFFICIAL_MARK = {
  src: '/brand/kdec-official-mark-320.webp',
  srcSet: '/brand/kdec-official-mark-160.webp 160w, /brand/kdec-official-mark-320.webp 320w, /brand/kdec-official-mark-640.webp 640w',
  png: '/brand/kdec-official-mark-320.png',
  // Intrinsic portrait ratio of the cropped mark (501 × 751).
  width: 501,
  height: 751,
}
export const KDEC_LOGO_PNG = KDEC_OFFICIAL_MARK.png
