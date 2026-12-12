import { describe, expect, it } from 'vitest'
import { buildWhatsAppUrl, hasValidWhatsAppNumber, normalizeWhatsAppNumber } from './phone.js'

describe('normalizeWhatsAppNumber', () => {
  it.each([
    ['01012345678', '201012345678'],          // local Egyptian mobile
    ['010 1234 5678', '201012345678'],
    ['0101-234-5678', '201012345678'],
    ['+20 101 234 5678', '201012345678'],     // international with +
    ['00201012345678', '201012345678'],       // international with 00
    ['201012345678', '201012345678'],         // already normalised
    ['0223456789', '20223456789'],            // Cairo landline
    ['+44 7700 900123', '447700900123'],      // other countries stay as they are
    ['٠١٠١٢٣٤٥٦٧٨', '201012345678'],         // typed with Arabic digits
    ['+٢٠ ١٠١ ٢٣٤ ٥٦٧٨', '201012345678'],
    ['۰۱۰۱۲۳۴۵۶۷۸', '201012345678'],         // Persian/Urdu digit forms
  ])('%s -> %s', (input, expected) => {
    expect(normalizeWhatsAppNumber(input)).toBe(expected)
  })

  it.each(['', '   ', '123', '0', '000', 'abc', '+', '1234567890123456', null, undefined, {}])(
    'rejects %j', value => {
      expect(normalizeWhatsAppNumber(value)).toBe('')
      expect(hasValidWhatsAppNumber(value)).toBe(false)
    },
  )
})

describe('buildWhatsAppUrl', () => {
  it('builds a wa.me link with the normalised number and an encoded message', () => {
    expect(buildWhatsAppUrl('01012345678', 'Hi & welcome / أهلاً'))
      .toBe(`https://wa.me/201012345678?text=${encodeURIComponent('Hi & welcome / أهلاً')}`)
  })

  it('falls back to the WhatsApp contact picker when the number is missing or invalid', () => {
    expect(buildWhatsAppUrl('', 'Hello')).toBe('https://wa.me/?text=Hello')
    expect(buildWhatsAppUrl('12', 'Hello')).toBe('https://wa.me/?text=Hello')
  })

  it('cannot be redirected to another site through the phone field', () => {
    expect(buildWhatsAppUrl('evil.com/@x', 'Hi')).toBe('https://wa.me/?text=Hi')
  })
})
