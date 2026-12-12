// One rule for avatar initials everywhere: the first letter of the first two words.
// Array.from keeps Arabic and other multi-unit characters whole.
export function initialsOf(name, fallback = '?') {
  const words = String(name || '').trim().split(/\s+/).filter(Boolean)
  const letters = words.map(word => Array.from(word)[0] || '').slice(0, 2).join('').toUpperCase()
  return letters || fallback
}
