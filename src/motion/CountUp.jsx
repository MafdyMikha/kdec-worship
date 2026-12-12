import { useRef } from 'react'
import { useCountUp } from './hooks.js'

/** An animated statistic. Screen readers get the final value only. */
export function CountUp({ value, format = v => v, className = '' }) {
  const ref = useRef(null)
  const display = useCountUp(value, ref)
  return <span ref={ref} className={`k-countup ${className}`}>
    <span aria-hidden="true">{format(display)}</span>
    <span className="sr-only">{format(Number(value) || 0)}</span>
  </span>
}
