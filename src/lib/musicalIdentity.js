// Musical identity: maps the worship roles configured in the database to an
// icon, a performer label and an (illustrative) stage zone. Roles are dynamic
// (admins can create any name in English or Arabic), so identity is resolved
// from the role's name, slug and category — never from specific users.

export const IDENTITIES = {
  'worship-leader':  { family: 'leadership', zone: 'lead',  en: 'Worship leader',   ar: 'قائد التسبيح' },
  'music-director':  { family: 'leadership', zone: 'front', en: 'Music director',   ar: 'المدير الموسيقي' },
  'service-leader':  { family: 'leadership', zone: 'front', en: 'Service leader',   ar: 'قائد الخدمة' },
  'vocalist':        { family: 'voice',      zone: 'front', en: 'Vocalist',         ar: 'مرنم' },
  'soprano':         { family: 'voice',      zone: 'front', en: 'Soprano',          ar: 'سوبرانو' },
  'alto':            { family: 'voice',      zone: 'front', en: 'Alto',             ar: 'ألتو' },
  'tenor':           { family: 'voice',      zone: 'front', en: 'Tenor',            ar: 'تينور' },
  'bass-vocal':      { family: 'voice',      zone: 'front', en: 'Bass vocalist',    ar: 'صوت باص' },
  'choir':           { family: 'voice',      zone: 'front', en: 'Choir',            ar: 'كورال' },
  'keyboard':        { family: 'keys',       zone: 'back',  en: 'Keyboardist',      ar: 'عازف كيبورد' },
  'piano':           { family: 'keys',       zone: 'mid',   en: 'Pianist',          ar: 'عازف بيانو' },
  'electric-guitar': { family: 'strings',    zone: 'mid',   en: 'Electric guitarist', ar: 'عازف جيتار كهربائي' },
  'acoustic-guitar': { family: 'strings',    zone: 'mid',   en: 'Acoustic guitarist', ar: 'عازف جيتار أكوستيك' },
  'bass-guitar':     { family: 'strings',    zone: 'back',  en: 'Bassist',          ar: 'عازف باص' },
  'violin':          { family: 'strings',    zone: 'mid',   en: 'Violinist',        ar: 'عازف كمان' },
  'cello':           { family: 'strings',    zone: 'mid',   en: 'Cellist',          ar: 'عازف تشيلو' },
  'oud':             { family: 'strings',    zone: 'mid',   en: 'Oud player',       ar: 'عازف عود' },
  'drums':           { family: 'percussion', zone: 'back',  en: 'Drummer',          ar: 'عازف درامز' },
  'percussion':      { family: 'percussion', zone: 'back',  en: 'Percussionist',    ar: 'عازف إيقاع' },
  'saxophone':       { family: 'winds',      zone: 'mid',   en: 'Saxophonist',      ar: 'عازف ساكسفون' },
  'winds':           { family: 'winds',      zone: 'mid',   en: 'Wind player',      ar: 'عازف آلات نفخ' },
  'aux':             { family: 'keys',       zone: 'mid',   en: 'Instrumentalist',  ar: 'عازف' },
  'sound-engineer':  { family: 'tech',       zone: 'booth', en: 'Sound engineer',   ar: 'مهندس الصوت' },
  'projection':      { family: 'tech',       zone: 'booth', en: 'Projection',       ar: 'العرض' },
  'lighting':        { family: 'tech',       zone: 'booth', en: 'Lighting',         ar: 'الإضاءة' },
  'camera':          { family: 'tech',       zone: 'booth', en: 'Camera',           ar: 'الكاميرا' },
  'media':           { family: 'tech',       zone: 'booth', en: 'Media',            ar: 'الميديا' },
  'serving':         { family: 'serving',    zone: 'booth', en: 'Serving',          ar: 'خادم' },
}

// Ordered: the most specific patterns come first. Both scripts are matched.
const RULES = [
  ['worship-leader', /worship\s*-?\s*lead|قائد\s*(ال)?(تسبيح|عبادة)|قائدة\s*(ال)?تسبيح/],
  ['music-director', /music(al)?\s*-?\s*director|band\s*-?\s*lead|مدير\s*(ال)?موسيق|مايسترو/],
  ['service-leader', /service\s*-?\s*lead|\bhost\b|\bmc\b|قائد\s*(ال)?(خدمة|اجتماع)|مقدم/],
  ['sound-engineer', /sound|audio|mix|foh|front\s*of\s*house|مهندس\s*(ال)?صوت|صوتيات|ساوند|هندسة\s*(ال)?صوت/],
  ['soprano', /soprano|سوبرانو/],
  ['alto', /\balto\b|ألتو|التو/],
  ['tenor', /tenor|تينور/],
  ['bass-vocal', /bass\s*-?\s*(vocal|voice|singer)|baritone|basso|صوت\s*باص|باريتون/],
  ['choir', /choir|chorus|كورال|كورس|خورس/],
  ['vocalist', /vocal|singer|voice|sing|مرنم|مرنمة|ترنيم|غناء|كورال|صوت/],
  ['keyboard', /key\s*board|\bkeys\b|synth|organ|كيبورد|كي\s*بورد|أورج|اورج|أورغ/],
  ['piano', /piano|pianist|بيانو/],
  ['cello', /cello|double\s*bass|contrabass|upright\s*bass|تشيلو|تشللو|كونترباص/],
  ['bass-guitar', /bass|باص|بيز/],
  ['electric-guitar', /electric|lead\s*guitar|إلكتري|الكتري|كهرب/],
  ['acoustic-guitar', /guitar|acoustic|جيتار|جيتارة|غيتار|أكوستيك|اكوستيك/],
  ['drums', /drum|طبول|درامز|درمز|درام/],
  ['percussion', /percussion|cajon|conga|bongo|darbuka|tabla|shaker|كاخون|إيقاع|ايقاع|دربكة|طبلة|(?:^|\s)(?:ال)?رق(?:\s|$)|(?:^|\s)(?:ال)?دف(?:\s|$)/],
  ['violin', /violin|viola|fiddle|كمان|فيولا/],
  ['oud', /\boud\b|qanun|kanun|عود|قانون/],
  ['saxophone', /sax|ساكس/],
  ['winds', /flute|trumpet|clarinet|horn|trombone|ney\b|wind|فلوت|ناي|ترومبيت|كلارينيت|نفخ/],
  ['lighting', /light|إضاءة|اضاءة/],
  ['camera', /camera|video|stream|broadcast|كاميرا|تصوير|بث|فيديو/],
  ['projection', /project|lyric|slide|presentation|propresenter|بروجكتر|بروجيكتور|عرض|كلمات|شرائح/],
  ['media', /media|social|ميديا|إعلام|اعلام/],
  ['aux', /aux|instrument|عازف|آلة|الة/],
]

const CATEGORY_FALLBACK = { vocals: 'vocalist', leadership: 'service-leader', instruments: 'aux', technical: 'media' }

const roleText = role => {
  if (!role) return { text: '', category: '' }
  if (typeof role === 'string') return { text: role, category: '' }
  return {
    text: [role.name, role.slug].filter(Boolean).join(' '),
    category: role.category?.slug || role.categorySlug || '',
  }
}

/** Resolve one role (a name string, or a worship_roles row) to an identity key. */
export function resolveIdentity(role) {
  const { text, category } = roleText(role)
  const value = String(text).toLowerCase().replace(/[_/]+/g, ' ')
  if (!value.trim()) return CATEGORY_FALLBACK[category] || 'serving'
  // A bare "Bass" belongs to the vocal family when the role is filed under vocals.
  if (category === 'vocals' && /bass|باص/.test(value) && !/guitar|جيتار/.test(value)) return 'bass-vocal'
  // "Pianist/Keys" is a keyboard seat; a role that only says piano is a pianist.
  for (const [key, pattern] of RULES) if (pattern.test(value)) return key
  return CATEGORY_FALLBACK[category] || 'serving'
}

export const identityInfo = key => IDENTITIES[key] || IDENTITIES.serving
export const identityLabel = (key, isAr = false) => identityInfo(key)[isAr ? 'ar' : 'en']

const personRoleNames = person => {
  if (!person) return []
  const roles = Array.isArray(person.roles) && person.roles.length ? person.roles : (person.role ? [person.role] : [])
  const primary = person.primaryRole || person.role || roles[0] || ''
  return [primary, ...roles.filter(role => role !== primary)].filter(Boolean)
}

/**
 * A member's musical identity from their role data: the primary role first,
 * then every other role they hold (deduplicated by role name, so no role is hidden).
 */
export function identityForPerson(person, worshipRoles = []) {
  const byName = new Map(worshipRoles.map(role => [String(role.name).toLowerCase(), role]))
  const seen = new Set()
  const all = personRoleNames(person).map(name => {
    const definition = byName.get(String(name).toLowerCase())
    return { roleName: name, key: resolveIdentity(definition || name) }
  }).filter(entry => {
    const name = String(entry.roleName).trim().toLowerCase()
    return !seen.has(name) && seen.add(name)
  })
  return { primary: all[0] || { roleName: '', key: 'serving' }, secondary: all.slice(1) }
}

const ZONE_ORDER = ['back', 'mid', 'front', 'lead', 'booth']
const LEAD_KEYS = new Set(['worship-leader'])

/**
 * Group a service team into illustrative stage zones (not an approved stage
 * plot). Members: [{ personId, role, person, status }]. Declined members are
 * left out; each zone lists members in a stable, readable order.
 */
export function buildStageArrangement(team = [], worshipRoles = []) {
  const byName = new Map(worshipRoles.map(role => [String(role.name).toLowerCase(), role]))
  const zones = Object.fromEntries(ZONE_ORDER.map(id => [id, []]))
  for (const member of team) {
    if (!member || member.status === 'declined') continue
    const key = resolveIdentity(byName.get(String(member.role || '').toLowerCase()) || member.role)
    const zone = LEAD_KEYS.has(key) ? 'lead' : identityInfo(key).zone
    zones[zone].push({ ...member, identity: key })
  }
  const familyRank = { percussion: 0, strings: 1, keys: 2, winds: 3, leadership: 4, voice: 5, tech: 6, serving: 7 }
  for (const id of ZONE_ORDER) {
    zones[id].sort((a, b) => (familyRank[identityInfo(a.identity).family] - familyRank[identityInfo(b.identity).family])
      || String(a.identity).localeCompare(String(b.identity))
      || String(a.person?.name || '').localeCompare(String(b.person?.name || '')))
  }
  return ZONE_ORDER.map(id => ({ id, members: zones[id] })).filter(zone => zone.members.length)
}

// Arabic display names for the default role catalogue. Custom role names are
// shown exactly as the team entered them; stored data is never rewritten.
const DEFAULT_ROLE_AR = {
  'worship leader': 'قائد التسبيح', 'music director': 'المدير الموسيقي', 'service leader': 'قائد الخدمة',
  'vocalist': 'مرنم', 'vocal': 'مرنم', 'background vocal': 'صوت مساند', 'choir': 'كورال',
  'pianist/keys': 'بيانو/كيبورد', 'piano': 'بيانو', 'keyboard': 'كيبورد',
  'acoustic guitar': 'جيتار أكوستيك', 'electric guitar': 'جيتار كهربائي', 'bass guitar': 'جيتار باص',
  'drummer': 'درامز', 'drums': 'درامز', 'percussion': 'إيقاع', 'violin': 'كمان', 'cello': 'تشيلو',
  'saxophone': 'ساكسفون', 'aux instrument': 'آلة مساعدة', 'sound engineer': 'مهندس الصوت',
  'projection': 'العرض', 'media': 'الميديا', 'lyrics': 'الكلمات', 'lighting': 'الإضاءة', 'camera': 'الكاميرا',
}

/** The role name to display: Arabic for known default roles in Arabic UI, otherwise unchanged. */
export function roleDisplayName(roleName, isAr) {
  if (!roleName) return ''
  if (!isAr) return String(roleName)
  return DEFAULT_ROLE_AR[String(roleName).trim().toLowerCase()] || String(roleName)
}
