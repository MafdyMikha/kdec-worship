try {
  const saved = localStorage.getItem('kdec_theme')
  const dark = saved === 'dark'
  document.documentElement.classList.toggle('dark', dark)
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  // The browser bar follows the app's own theme, not the phone's system setting.
  document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', dark ? '#161d22' : '#ffffff'))
} catch {
  document.documentElement.classList.remove('dark')
  document.documentElement.style.colorScheme = 'light'
}

try { document.documentElement.dataset.reduceTransparency=String(localStorage.getItem('kdec_reduce_transparency')==='true') } catch { /* Solid fallbacks remain available via system settings. */ }

// Motion level before first paint: the person's choice, capped by the OS setting.
try {
  const stored = localStorage.getItem('kdec_motion')
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const chosen = ['full','reduced','minimal'].includes(stored) ? stored : reduced ? 'reduced' : 'full'
  document.documentElement.dataset.motion = reduced && chosen === 'full' ? 'reduced' : chosen
} catch { document.documentElement.dataset.motion = 'reduced' }
