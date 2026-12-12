import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { MOTION_STORAGE_KEY, resolveMotionLevel } from './tokens.js'

const MotionContext = createContext({ level: 'full', preference: 'auto', setPreference: () => {}, systemReduced: false })

const readStored = () => {
  try { return localStorage.getItem(MOTION_STORAGE_KEY) || 'auto' } catch { return 'auto' }
}
const systemQuery = () => typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null

export function MotionProvider({ children }) {
  const [preference, setPreferenceState] = useState(readStored)
  const [systemReduced, setSystemReduced] = useState(() => Boolean(systemQuery()?.matches))

  useEffect(() => {
    const query = systemQuery()
    if (!query) return undefined
    const update = () => setSystemReduced(query.matches)
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])

  const level = resolveMotionLevel(preference === 'auto' ? null : preference, systemReduced)

  useEffect(() => { document.documentElement.dataset.motion = level }, [level])

  const setPreference = useCallback(value => {
    setPreferenceState(value)
    try {
      if (value === 'auto') localStorage.removeItem(MOTION_STORAGE_KEY)
      else localStorage.setItem(MOTION_STORAGE_KEY, value)
    } catch { /* The choice still applies for this visit. */ }
  }, [])

  const value = useMemo(() => ({ level, preference, setPreference, systemReduced }), [level, preference, setPreference, systemReduced])
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useMotion = () => useContext(MotionContext)
