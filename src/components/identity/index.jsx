import { useRef } from 'react'
import glyphs from './glyphs.jsx'
import { identityForPerson, identityInfo, identityLabel, roleDisplayName } from '../../lib/musicalIdentity.js'
import { iconIntensity, useInView, useMotion } from '../../motion'
import { useLang } from '../../lib/i18n.jsx'
import { safeAvatarUrl } from '../../lib/avatarUrl.js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
import './identity.css'

/**
 * One icon from the musical identity family.
 * intensity: 'full' loops while on screen (hero, profile),
 *            'subtle' plays only while its host is hovered or focused (cards),
 *            'static' never animates (lists, menus, dense tables).
 * The motion level can only lower the intensity, never raise it.
 */
export function MusicalIcon({ identity = 'serving', intensity = 'static', size = 40, label, className = '' }) {
  const { level } = useMotion()
  const { isAr } = useLang()
  const ref = useRef(null)
  const effective = iconIntensity(level, intensity)
  // Only full-intensity icons need to know if they are on screen; the rest never loop.
  const onScreen = useInView(ref, { rootMargin: '40px', enabled: effective === 'full' })
  const Glyph = glyphs[identity] || glyphs.serving
  const info = identityInfo(identity)
  const name = label ?? identityLabel(identity, isAr)
  return <svg ref={ref} viewBox="0 0 64 64" width={size} height={size}
    className={`mi ${className}`} data-identity={identity} data-family={info.family}
    data-intensity={effective} data-live={effective === 'full' && onScreen ? 'true' : 'false'}
    role={name ? 'img' : undefined} aria-label={name || undefined} aria-hidden={name ? undefined : 'true'}
    focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <Glyph/>
  </svg>
}

/** Icon in a tinted medallion, optionally with its label. */
export function IdentityBadge({ identity, roleName, intensity = 'static', size = 'md', showLabel = false, className = '' }) {
  const { isAr } = useLang()
  const px = { xs: 18, sm: 22, md: 28, lg: 40, xl: 64 }[size] || 28
  const label = roleDisplayName(roleName, isAr) || identityLabel(identity, isAr)
  return <span className={`mi-badge mi-badge-${size} ${className}`} data-family={identityInfo(identity).family} title={showLabel ? undefined : label}>
    <span className="mi-badge-disc"><MusicalIcon identity={identity} intensity={intensity} size={px} label={showLabel ? '' : label}/></span>
    {showLabel && <span className="mi-badge-label" dir="auto">{label}</span>}
  </span>
}

const initialsOf = name => String(name || '?').trim().split(/\s+/).map(word => Array.from(word)[0] || '').slice(0, 2).join('').toUpperCase() || '?'

/** Profile picture (or initials) with the member's primary identity chip. */
export function MemberAvatar({ person, worshipRoles, identity, size = 'md', intensity = 'static', showIdentity = true, className = '' }) {
  const key = identity || identityForPerson(person, worshipRoles).primary.key
  const photo = safeAvatarUrl(person?.avatar_url || person?.avatarUrl, SUPABASE_URL)
  return <span className={`k-avatar k-avatar-${size} ${className}`} data-family={identityInfo(key).family}>
    <span className="k-avatar-face" aria-hidden="true">
      <span className="k-avatar-initials">{initialsOf(person?.name || person?.email)}</span>
      {photo && <img src={photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true }}/>}
    </span>
    {showIdentity && <span className="k-avatar-chip"><MusicalIcon identity={key} intensity={intensity} size={size === 'xl' ? 30 : size === 'lg' ? 20 : 15}/></span>}
  </span>
}

/** Avatar, name and roles in one row: primary role prominent, secondary roles beside it. */
export function MemberIdentity({ person, worshipRoles, roleName, intensity = 'static', size = 'md', children, className = '' }) {
  const { isAr } = useLang()
  const identity = identityForPerson(person, worshipRoles)
  const primary = roleName ? { roleName, key: identityForPerson({ roles: [roleName] }, worshipRoles).primary.key } : identity.primary
  return <span className={`k-member ${className}`}>
    <MemberAvatar person={person} identity={primary.key} size={size} intensity={intensity}/>
    <span className="k-member-text">
      <span className="k-member-name" dir="auto">{person?.name || person?.email || (isAr ? 'عضو' : 'Member')}</span>
      <span className="k-member-role" dir="auto">{roleDisplayName(primary.roleName, isAr) || identityLabel(primary.key, isAr)}
        {!roleName && identity.secondary.length > 0 && <span className="k-member-secondary"> · {identity.secondary.map(entry => roleDisplayName(entry.roleName, isAr)).join(' · ')}</span>}
      </span>
      {children}
    </span>
  </span>
}
