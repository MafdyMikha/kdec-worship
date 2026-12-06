import { Children, cloneElement, isValidElement } from 'react'
import { useMotion } from './MotionProvider.jsx'
import { useReveal } from './hooks.js'
import { revealMode, staggerDelay, STAGGER } from './tokens.js'

/**
 * Reveals a block once as it scrolls into view. With `stagger`, direct
 * children enter in sequence (capped, so long lists never wait).
 * Content is never hidden when motion is minimal or observers are missing.
 */
export function Reveal({ as = 'div', className = '', stagger = false, step = STAGGER.base, delay = 0, children, style, ...props }) {
  const Tag = as
  const { level } = useMotion()
  const [ref, revealed] = useReveal()
  const mode = revealMode(level)
  const items = stagger ? Children.map(children, (child, index) => isValidElement(child)
    ? cloneElement(child, { style: { ...child.props.style, '--reveal-delay': `${delay + staggerDelay(index, step)}ms` } })
    : child) : children
  return <Tag ref={ref} className={`k-reveal ${stagger ? 'k-reveal-stagger' : ''} ${className}`}
    data-reveal={mode} data-revealed={revealed || mode === 'none' ? 'true' : 'false'}
    style={stagger ? style : { ...style, '--reveal-delay': `${delay}ms` }} {...props}>{items}</Tag>
}

