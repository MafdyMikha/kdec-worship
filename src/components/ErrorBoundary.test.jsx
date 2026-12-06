import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import ErrorBoundary from './ErrorBoundary.jsx'

function Bomb({ explode }) {
  if (explode) throw new Error('boom')
  return <p>All good</p>
}

describe('ErrorBoundary', () => {
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}) })
  afterEach(() => { vi.restoreAllMocks(); document.documentElement.lang = 'en' })

  it('renders children when nothing fails', () => {
    render(<ErrorBoundary><Bomb explode={false} /></ErrorBoundary>)
    expect(screen.getByText('All good')).toBeInTheDocument()
  })

  it('shows an English recovery screen instead of a blank page', () => {
    document.documentElement.lang = 'en'
    render(<ErrorBoundary><Bomb explode /></ErrorBoundary>)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveAttribute('dir', 'ltr')
    expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload app' })).toBeInTheDocument()
  })

  it('shows an Arabic right-to-left recovery screen when the app is in Arabic', () => {
    document.documentElement.lang = 'ar'
    render(<ErrorBoundary><Bomb explode /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveAttribute('dir', 'rtl')
    expect(screen.getByRole('heading', { name: 'حدث خطأ ما' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'حاول مرة أخرى' })).toBeInTheDocument()
  })

  it('"Try again" renders the children again once the problem is gone', () => {
    function Harness() {
      const [explode, setExplode] = useState(true)
      return (
        <>
          <button type="button" onClick={() => setExplode(false)}>fix</button>
          <ErrorBoundary><Bomb explode={explode} /></ErrorBoundary>
        </>
      )
    }
    render(<Harness />)
    fireEvent.click(screen.getByText('fix'))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByText('All good')).toBeInTheDocument()
  })
})
