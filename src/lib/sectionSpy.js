// Decides which page section the reader is on, for the dashboard's section chips.
// sections: [{ id, top, bottom }] in viewport pixels, in page order.
// Returns null above the first section, the last section once the page bottom is reached,
// and otherwise the last section whose top has passed the reading line.
export function pickActiveSection(sections, viewportHeight, { line = 0.3, atEnd = false } = {}) {
  if (!sections.length) return null
  const last = sections[sections.length - 1]
  if (atEnd && last.top < viewportHeight) return last.id
  const readingLine = viewportHeight * line
  let current = null
  for (const section of sections) {
    if (section.top <= readingLine) current = section.id
  }
  return current
}

export function isScrolledToEnd(scroller, tolerance = 4) {
  if (!scroller) return false
  return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight <= tolerance
}

// The dashboard scrolls inside the app's main container, not the window.
export function findScrollParent(element) {
  let node = element?.parentElement
  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node
    node = node.parentElement
  }
  return document.scrollingElement || document.documentElement
}
