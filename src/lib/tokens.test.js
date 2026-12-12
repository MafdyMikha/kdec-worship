import { describe, expect, it } from 'vitest'
import {
  createSecureToken, isStrongInviteCode, isValidAttendanceToken, isValidInviteCode, normalizeToken,
} from './tokens.js'

describe('createSecureToken', () => {
  it('creates 32 upper-case hex characters (128 bits) by default', () => {
    const token = createSecureToken()
    expect(token).toMatch(/^[0-9A-F]{32}$/)
    expect(isStrongInviteCode(token)).toBe(true)
  })

  it('creates 64 hex characters for attendance tokens', () => {
    expect(isValidAttendanceToken(createSecureToken(32))).toBe(true)
  })

  it('never repeats across many calls', () => {
    const tokens = new Set(Array.from({ length: 1000 }, () => createSecureToken()))
    expect(tokens.size).toBe(1000)
  })

  it('refuses weak lengths and missing secure randomness', () => {
    expect(() => createSecureToken(4)).toThrow(RangeError)
    expect(createSecureToken(8)).toMatch(/^[0-9A-F]{16}$/)
    expect(() => createSecureToken(16.5)).toThrow(RangeError)
    expect(() => createSecureToken(16, {})).toThrow(/not available/)
  })

  it('uses the provided random source', () => {
    const fake = { getRandomValues: bytes => bytes.fill(171) }
    expect(createSecureToken(16, fake)).toBe('AB'.repeat(16))
  })
})

describe('invitation codes', () => {
  it('accepts new 32-hex codes and old 8-character codes', () => {
    expect(isValidInviteCode('0123456789ABCDEF0123456789ABCDEF')).toBe(true)
    expect(isValidInviteCode('K7Q2ZP9M')).toBe(true)
    expect(isValidInviteCode('  0123456789abcdef0123456789abcdef  ')).toBe(true)
  })

  it('rejects short, empty, non-string and injected values', () => {
    for (const bad of ['', 'ABC', '1234567', null, undefined, 12345678, "ABCDEFGH' or '1'='1", 'ABCD EFGH', '<script>x</script>', 'A'.repeat(129)]) {
      expect(isValidInviteCode(bad)).toBe(false)
    }
  })

  it('only treats 32+ hex codes as strong enough for new invitations', () => {
    expect(isStrongInviteCode('K7Q2ZP9M')).toBe(false)
    expect(isStrongInviteCode('Z'.repeat(32))).toBe(false)
    expect(isStrongInviteCode('a'.repeat(32))).toBe(true)
  })
})

describe('attendance QR tokens', () => {
  it('accepts exactly 64 hex characters in either case', () => {
    expect(isValidAttendanceToken('a'.repeat(64))).toBe(true)
    expect(isValidAttendanceToken('F'.repeat(64))).toBe(true)
    expect(isValidAttendanceToken(` ${'0'.repeat(64)}\n`)).toBe(true)
  })

  it('rejects anything else', () => {
    for (const bad of ['', 'a'.repeat(63), 'a'.repeat(65), 'g'.repeat(64), null, {}, '../'.repeat(22)]) {
      expect(isValidAttendanceToken(bad)).toBe(false)
    }
  })

  it('normalizeToken only trims strings', () => {
    expect(normalizeToken('  x ')).toBe('x')
    expect(normalizeToken(5)).toBe('')
  })
})
