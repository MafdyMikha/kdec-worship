import { KDEC_MARKS } from '../assets/kdecLogo.js'

/**
 * The official church mark, set directly on the surface with no tile.
 *
 * variant="mark"    – the mark alone (height comes from CSS: --brand-mark-h)
 * variant="lockup"  – the tower beside "KDEC Worship" set in the display face
 * form              – "full" (with the Arabic wordmark) or "tower"; small and
 *                     compact uses default to the tower so nothing is illegible
 * surface           – "auto" follows the theme (blue in light, white in dark);
 *                     "dark" always uses the white mark (navy panels)
 */
export default function BrandLogo({ variant = 'mark', form, surface = 'auto', compact = false, className = '', label = 'Kasr El Dobara Evangelical Church', sizes = '96px', eager = false }) {
  const shape = form || (variant === 'lockup' || compact ? 'tower' : 'full')
  const art = KDEC_MARKS[shape]
  const alt = variant === 'mark' ? label : ''
  const image = (tone, hidden) => <img className={`kdec-ink kdec-ink-${tone}`} src={art[tone].src} srcSet={art[tone].srcSet} sizes={sizes}
    width={art.width} height={art.height} alt={hidden ? '' : alt} decoding="async" loading={eager ? 'eager' : 'lazy'} draggable="false"/>
  const mark = <span className={`kdec-mark kdec-mark-${shape} ${compact ? 'is-compact' : ''} ${variant === 'mark' ? className : ''}`}
    data-surface={surface} style={{ '--brand-ratio': `${art.width} / ${art.height}` }}>
    {surface === 'dark' ? image('white') : <>{image('blue')}{image('white')}</>}
  </span>
  if (variant === 'mark') return mark
  return <span className={`kdec-lockup ${className}`} data-surface={surface} role="img" aria-label={`${label} · KDEC Worship`}>
    {mark}
    <span className="kdec-lockup-word" aria-hidden="true"><strong>KDEC</strong><span>Worship</span></span>
  </span>
}
