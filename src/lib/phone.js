// WhatsApp click-to-chat (wa.me) needs the full international number as
// digits only, with no "+" or leading zeros. Numbers saved in local Egyptian
// format (01xxxxxxxxx, 02xxxxxxxx) get the Egypt country code 20.
const MIN_DIGITS = 8
const MAX_DIGITS = 15 // E.164 limit

export function normalizeWhatsAppNumber(value) {
  if (typeof value !== 'string' && typeof value !== 'number') return ''
  let digits = String(value)
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)) // Arabic-Indic ٠-٩
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0)) // Extended Arabic-Indic ۰-۹
    .replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2) // 0020… international prefix
  else if (digits.startsWith('0')) digits = `20${digits.slice(1)}` // local Egyptian number
  return digits.length >= MIN_DIGITS && digits.length <= MAX_DIGITS && !digits.startsWith('0') ? digits : ''
}

export const hasValidWhatsAppNumber = value => normalizeWhatsAppNumber(value) !== ''

// Without a valid number WhatsApp opens its contact picker with the message.
export function buildWhatsAppUrl(phone, message = '') {
  const number = normalizeWhatsAppNumber(phone)
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}
