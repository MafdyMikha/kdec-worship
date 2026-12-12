import { useEffect, useRef, useState } from 'react'
import { useMotion } from './MotionProvider.jsx'
import { DURATION, PARALLAX, REVEAL, easeOutCubic } from './tokens.js'

const supportsObserver = () => typeof window !== 'undefined' && 'IntersectionObserver' in window

/** True while the element is on screen (or once, with { once: true }). */
export function useInView(ref, { once = false, rootMargin = '0px', threshold = 0, enabled = true } = {}) {
  const [inView, setInView] = useState(() => !supportsObserver())
  useEffect(() => {
    const element = ref.current
    if (!enabled || !element || !supportsObserver()) return undefined
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting)
      if (entry.isIntersecting && once) observer.disconnect()
    }, { rootMargin, threshold })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, once, rootMargin, threshold, enabled])
  return inView
}

/** Reveals content once when it scrolls into view. Never hides content without the observer. */
export function useReveal() {
  const ref = useRef(null)
  const revealed = useInView(ref, { once: true, rootMargin: REVEAL.rootMargin, threshold: REVEAL.threshold })
  return [ref, revealed]
}

/** Counts from 0 to value when visible; returns the final value immediately when motion is limited. */
export function useCountUp(value, ref) {
  const { level } = useMotion()
  const target = Number.isFinite(Number(value)) ? Number(value) : 0
  const inView = useInView(ref, { once: true, threshold: .4 })
  const [display, setDisplay] = useState(level === 'full' ? 0 : target)
  useEffect(() => {
    if (level !== 'full' || !inView) return undefined
    let frame = 0
    const start = performance.now()
    const tick = now => {
      const progress = easeOutCubic((now - start) / DURATION.count)
      setDisplay(Math.round(target * progress))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, level, target])
  // Limited motion shows the final value straight away.
  return level === 'full' ? display : target
}

/**
 * Subtle parallax: translates the element against the scroll of the page's
 * scroll container. Transform-only, rAF-throttled, off below full motion.
 */
export function useParallax(ref, factor = .12) {
  const { level } = useMotion()
  useEffect(() => {
    const element = ref.current
    if (!element || level !== 'full') { if (element) element.style.removeProperty('--parallax'); return undefined }
    const scroller = element.closest('main') || window
    let frame = 0
    const update = () => {
      frame = 0
      const top = scroller === window ? window.scrollY : scroller.scrollTop
      const shift = Math.max(-PARALLAX.max, Math.min(PARALLAX.max, top * factor))
      element.style.setProperty('--parallax', `${shift.toFixed(1)}px`)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
      element.style.removeProperty('--parallax')
    }
  }, [ref, factor, level])
}
