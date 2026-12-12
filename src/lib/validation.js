const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

export function normalizeRequiredText(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\s+/gu, ' ')
}

export function isBlankText(value) {
  return normalizeRequiredText(value).length === 0
}

export function normalizeEmail(value) {
  return String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase('en')
}

export function isValidEmail(value) {
  const normalized = normalizeEmail(value)
  return normalized.length <= 254 && EMAIL_PATTERN.test(normalized)
}

// New and reset passwords. Keep in step with Supabase Auth → Providers → Email →
// "Minimum password length" so the server enforces the same rule.
export const PASSWORD_MIN_LENGTH = 8

export function isPasswordLongEnough(value) {
  return typeof value === 'string' && Array.from(value).length >= PASSWORD_MIN_LENGTH
}

// Maximum lengths, kept in step with the database triggers in
// supabase/migrations/20261206120400_text_input_limits.sql.
export const TEXT_LIMITS = Object.freeze({
  announcementTitle: 200,
  announcementContent: 10000,
  personName: 120,
  phone: 32,
  notes: 2000,
})
