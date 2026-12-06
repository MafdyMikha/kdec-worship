import { describe, expect, it } from 'vitest'
import { attendanceCodeError } from './attendancePolicy.js'

// Cairo is UTC+2 in November.
const session = {
  session_date: '2026-11-02', session_time: '19:00', end_time: '20:00',
  active: true, expires_at: '2026-11-03T00:00:00Z',
}
const at = iso => new Date(iso)
const check = (now, overrides = {}, code = {}) =>
  attendanceCodeError({ ...session, ...overrides }, code, overrides.session_date || session.session_date, at(now))

describe('attendance QR check-in window', () => {
  it('opens exactly 60 minutes before the start', () => {
    expect(check('2026-11-02T15:59:59Z')).toMatch(/not active yet/)
    expect(check('2026-11-02T16:00:00Z')).toBe('')
  })

  it('stays open during the event and closes at the scheduled end', () => {
    expect(check('2026-11-02T17:30:00Z')).toBe('')
    expect(check('2026-11-02T17:59:59Z')).toBe('')
    expect(check('2026-11-02T18:00:00Z')).toMatch(/expired/)
  })

  it('rejects a code shared the morning of the event or the next day', () => {
    expect(check('2026-11-02T06:00:00Z')).toMatch(/not active yet/)
    expect(check('2026-11-03T09:00:00Z')).toMatch(/expired/)
  })

  it('never stays open past the session expiry', () => {
    expect(check('2026-11-02T17:30:00Z', { expires_at: '2026-11-02T17:00:00Z' })).toMatch(/expired/)
  })

  it('supports events that run past midnight', () => {
    const overnight = { session_time: '22:00', end_time: '01:00', session_end_date: '2026-11-03', expires_at: '2026-11-04T00:00:00Z' }
    expect(check('2026-11-02T22:30:00Z', overnight)).toBe('') // 00:30 Cairo
    expect(check('2026-11-02T23:00:00Z', overnight)).toMatch(/expired/) // 01:00 Cairo
  })

  it('rejects revoked, missing, closed and wrong-day codes', () => {
    expect(check('2026-11-02T17:30:00Z', {}, { revoked: true })).toMatch(/revoked or is invalid/)
    expect(attendanceCodeError(session, null, '2026-11-02', at('2026-11-02T17:30:00Z'))).toMatch(/invalid/)
    expect(attendanceCodeError(null, {}, '2026-11-02', at('2026-11-02T17:30:00Z'))).toMatch(/invalid/)
    expect(check('2026-11-02T17:30:00Z', { active: false })).toMatch(/closed/)
    expect(attendanceCodeError(session, {}, '2026-11-03', at('2026-11-03T17:30:00Z'))).toMatch(/occurrence/)
  })
})
