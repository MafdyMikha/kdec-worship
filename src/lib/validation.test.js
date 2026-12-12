import { describe, expect, it } from 'vitest'
import { PASSWORD_MIN_LENGTH, isPasswordLongEnough, isValidEmail, normalizeEmail } from './validation.js'

describe('password length', () => {
  it('requires at least 8 characters', () => {
    expect(PASSWORD_MIN_LENGTH).toBe(8)
    expect(isPasswordLongEnough('1234567')).toBe(false)
    expect(isPasswordLongEnough('12345678')).toBe(true)
  })

  it('counts Arabic letters and emoji as single characters', () => {
    expect(isPasswordLongEnough('كلمةسر12')).toBe(true)
    expect(isPasswordLongEnough('🎵🎵🎵🎵🎵🎵🎵')).toBe(false)
  })

  it('rejects missing or non-string values', () => {
    for (const value of [undefined, null, 12345678, {}]) expect(isPasswordLongEnough(value)).toBe(false)
  })
})

describe('email', () => {
  it('normalises and validates addresses', () => {
    expect(normalizeEmail('  Name@Example.COM ')).toBe('name@example.com')
    expect(isValidEmail('name@example.com')).toBe(true)
    expect(isValidEmail('name@example')).toBe(false)
    expect(isValidEmail(`${'a'.repeat(250)}@x.co`)).toBe(false)
  })
})

describe('TEXT_LIMITS', () => {
  it('match the database limits', async () => {
    const { TEXT_LIMITS } = await import('./validation.js')
    const { readFileSync } = await import('node:fs')
    const { cwd } = await import('node:process')
    const sql = readFileSync(`${cwd()}/supabase/migrations/20261206120400_text_input_limits.sql`, 'utf8')
    expect(sql).toContain(`old.title end, ins, ${TEXT_LIMITS.announcementTitle}, 'Title'`)
    expect(sql).toContain(`old.content end, ins, ${TEXT_LIMITS.announcementContent}, 'Message'`)
    expect(sql).toContain(`old.name end, ins, ${TEXT_LIMITS.personName}, 'Name'`)
    expect(sql).toContain(`old.phone end, ins, ${TEXT_LIMITS.phone}, 'Phone'`)
    expect(sql).toContain(`old.notes end, ins, ${TEXT_LIMITS.notes}, 'Notes'`)
  })
})
