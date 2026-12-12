// Central motion tokens. CSS mirrors these as --motion-* custom properties
// (see src/styles/motion.css); JavaScript animations read them from here.

export const MOTION_LEVELS = ['full', 'reduced', 'minimal']
export const MOTION_STORAGE_KEY = 'kdec_motion'

export const DURATION = { instant: 120, quick: 200, base: 360, slow: 620, cinematic: 950, count: 1100 }

export const EASE = {
  standard: 'cubic-bezier(.2,.7,.2,1)',
  emphasized: 'cubic-bezier(.16,1,.3,1)',
  // A gentle overshoot that reads as a spring without a physics engine.
  spring: 'cubic-bezier(.34,1.45,.64,1)',
  exit: 'cubic-bezier(.4,0,1,1)',
}

export const STAGGER = { tight: 45, base: 75, loose: 120, max: 8 }

export const REVEAL = { distance: 18, threshold: 0.12, rootMargin: '0px 0px -6% 0px' }

export const PARALLAX = { max: 28 }

// How much an icon may animate in each context, before the motion level applies.
export const ICON_INTENSITY = { hero: 'full', profile: 'full', stage: 'subtle', card: 'subtle', list: 'static', inline: 'static' }

/** The effective level: the person's choice, capped by the OS reduced-motion setting. */
export function resolveMotionLevel(stored, prefersReduced = false) {
  const chosen = MOTION_LEVELS.includes(stored) ? stored : prefersReduced ? 'reduced' : 'full'
  return prefersReduced && chosen === 'full' ? 'reduced' : chosen
}

/** Icon animation actually allowed for a context at a motion level. */
export function iconIntensity(level, requested = 'static') {
  if (level !== 'full') return 'static'
  const intensity = ICON_INTENSITY[requested] || requested
  return ['full', 'subtle', 'static'].includes(intensity) ? intensity : 'static'
}

/** Reveal style for a level: movement, fade only, or none. */
export function revealMode(level) {
  return level === 'full' ? 'rise' : level === 'reduced' ? 'fade' : 'none'
}

/** Stagger delay for the nth item, capped so long lists never wait. */
export function staggerDelay(index, step = STAGGER.base) {
  return Math.min(Math.max(0, index), STAGGER.max) * step
}

/** Ease-out cubic progress for counters. */
export const easeOutCubic = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3)
