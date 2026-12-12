// Random tokens and format checks for invitation codes and attendance QR codes.
// The database is the real authority (it checks code, email, status, expiry
// and membership); these checks only stop obviously malformed values early.

export function createSecureToken(byteLength = 16, cryptoSource = globalThis.crypto) {
  if (!Number.isInteger(byteLength) || byteLength < 8) throw new RangeError('Tokens need at least 8 random bytes')
  if (!cryptoSource?.getRandomValues) throw new Error('Secure random numbers are not available')
  const bytes = cryptoSource.getRandomValues(new Uint8Array(byteLength))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export const normalizeToken = value => (typeof value === 'string' ? value.trim() : '')

// New invitations use 32+ hex characters (matches the database rule).
export const isStrongInviteCode = value => /^[0-9A-Fa-f]{32,128}$/.test(normalizeToken(value))

// Older invitations used 8 letters/digits and may still be pending after a
// renewal, so redemption accepts both formats.
export const isValidInviteCode = value => /^[0-9A-Za-z]{8,128}$/.test(normalizeToken(value))

// Attendance QR tokens are always 64 hex characters (32 random bytes).
export const isValidAttendanceToken = value => /^[0-9A-Fa-f]{64}$/.test(normalizeToken(value))
