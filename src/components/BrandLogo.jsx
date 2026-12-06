import { KDEC_OFFICIAL_MARK } from '../assets/kdecLogo.js'

/**
 * The official church mark, always on its own white ground so its original
 * colours and proportions stay intact in light and dark themes.
 *
 * variant="mark"    – the mark alone (sizes are set by CSS via --brand-mark-h)
 * variant="lockup"  – mark + "KDEC Worship" set in the interface typeface
 */
export default function BrandLogo({ variant = 'mark', compact = false, className = '', label = 'Kasr El Dobara Evangelical Church', sizes = '96px', eager = false }) {
  const mark = <span className={`kdec-mark ${compact ? 'is-compact' : ''} ${variant === 'mark' ? className : ''}`}>
    <img src={KDEC_OFFICIAL_MARK.src} srcSet={KDEC_OFFICIAL_MARK.srcSet} sizes={sizes}
      width={KDEC_OFFICIAL_MARK.width} height={KDEC_OFFICIAL_MARK.height}
      alt={variant === 'mark' ? label : ''} decoding="async" loading={eager ? 'eager' : 'lazy'} draggable="false"/>
  </span>
  if (variant === 'mark') return mark
  return <span className={`kdec-lockup ${className}`} role="img" aria-label={`${label} · KDEC Worship`}>
    {mark}
    <span className="kdec-lockup-word" aria-hidden="true"><strong>KDEC</strong><span>Worship</span></span>
  </span>
}
