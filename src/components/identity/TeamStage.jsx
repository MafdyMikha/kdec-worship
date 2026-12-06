import { useId, useState } from 'react'
import { LayoutList, Theater } from 'lucide-react'
import { buildStageArrangement, roleDisplayName } from '../../lib/musicalIdentity.js'
import { useLang } from '../../lib/i18n.jsx'
import { Reveal } from '../../motion'
import { MemberAvatar, MemberIdentity } from './index.jsx'
import './stage.css'

const VIEW_KEY = 'kdec_team_view'
const readView = () => { try { return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'stage' } catch { return 'stage' } }

const STATUS = {
  confirmed: { en: 'Confirmed', ar: 'مؤكد' },
  pending: { en: 'Awaiting reply', ar: 'بانتظار الرد' },
  declined: { en: 'Declined', ar: 'معتذر' },
}

function Seat({ member, currentUserId, worshipRoles, isAr, style }) {
  const status = STATUS[member.status] || STATUS.pending
  const isMe = member.personId === currentUserId
  const role = roleDisplayName(member.role, isAr)
  return <li style={style} className="k-seat mi-host" data-status={member.status} data-me={isMe || undefined}
    aria-label={`${member.person?.name || ''}, ${role}, ${status[isAr ? 'ar' : 'en']}${isMe ? (isAr ? '، أنت' : ', you') : ''}`}>
    <MemberAvatar person={member.person} worshipRoles={worshipRoles} identity={member.identity} size="lg" intensity="subtle"/>
    <span className="k-seat-name" dir="auto">{member.person?.name?.split(/\s+/)[0] || '—'}{isMe && <span className="k-seat-me">{isAr ? 'أنت' : 'You'}</span>}</span>
    <span className="k-seat-role" dir="auto" title={role}>{role}</span>
    <span className="k-seat-status"><span className="k-status-dot" aria-hidden="true"/>{status[isAr ? 'ar' : 'en']}</span>
  </li>
}

/**
 * The team serving at one service, as an illustrative stage or a plain list.
 * team: [{ personId, role, status, person }]
 */
export default function TeamStage({ team = [], worshipRoles = [], currentUserId, title, compact = false }) {
  const { isAr } = useLang()
  const [view, setView] = useState(readView)
  const headingId = useId()
  const zones = buildStageArrangement(team, worshipRoles)
  const byId = Object.fromEntries(zones.map(zone => [zone.id, zone.members]))
  const front = byId.front || []
  const lead = byId.lead || []
  const half = Math.ceil(front.length / 2)
  const rows = [
    { id: 'back', members: byId.back || [] },
    { id: 'mid', members: byId.mid || [] },
    { id: 'front', members: [...front.slice(0, half), ...lead, ...front.slice(half)] },
  ].filter(row => row.members.length)
  const booth = byId.booth || []
  const all = [...rows.flatMap(row => row.members), ...booth]
  const choose = next => { setView(next); try { localStorage.setItem(VIEW_KEY, next) } catch { /* view still changes */ } }
  const copy = (en, ar) => isAr ? ar : en

  return <div className={`k-team ${compact ? 'is-compact' : ''}`} aria-labelledby={title ? headingId : undefined}>
    <div className="k-team-bar">
      {title && <p id={headingId} className="k-team-title" dir="auto">{title}</p>}
      <div className="k-segmented" role="group" aria-label={copy('Team view', 'طريقة العرض')}>
        <button type="button" aria-pressed={view === 'stage'} onClick={() => choose('stage')}><Theater size={15} aria-hidden="true"/>{copy('Stage', 'المسرح')}</button>
        <button type="button" aria-pressed={view === 'list'} onClick={() => choose('list')}><LayoutList size={15} aria-hidden="true"/>{copy('List', 'قائمة')}</button>
      </div>
    </div>

    {!all.length && <p className="k-muted">{copy('No one is assigned yet.', 'لم يتم تعيين أحد بعد.')}</p>}

    {all.length > 0 && view === 'stage' && <figure className="k-stage">
      <div className="k-stage-floor">
        {rows.map(row => <Reveal as="ul" key={row.id} stagger step={60} className={`k-stage-row k-stage-${row.id}`}
          aria-label={{ back: copy('Back line', 'الصف الخلفي'), mid: copy('Instruments', 'الآلات'), front: copy('Vocals and leading', 'الأصوات والقيادة') }[row.id]}>
          {row.members.map(member => <Seat key={`${member.personId}-${member.role}`} member={member} currentUserId={currentUserId} worshipRoles={worshipRoles} isAr={isAr}/>)}
        </Reveal>)}
      </div>
      {booth.length > 0 && <Reveal as="ul" stagger step={60} className="k-stage-row k-stage-booth" aria-label={copy('Sound, media and production', 'الصوت والميديا والإنتاج')}>
        {booth.map(member => <Seat key={`${member.personId}-${member.role}`} member={member} currentUserId={currentUserId} worshipRoles={worshipRoles} isAr={isAr}/>)}
      </Reveal>}
      <figcaption>{copy('Illustrative arrangement by role. It is not an approved stage plot.', 'ترتيب توضيحي حسب الدور، وليس مخطط مسرح معتمدًا.')}</figcaption>
    </figure>}

    {all.length > 0 && view === 'list' && <Reveal as="ul" stagger step={35} className="k-team-list">
      {all.map(member => <li key={`${member.personId}-${member.role}`} data-status={member.status}>
        <MemberIdentity person={member.person} worshipRoles={worshipRoles} roleName={member.role} size="sm"/>
        <span className="k-seat-status"><span className="k-status-dot" aria-hidden="true"/>{(STATUS[member.status] || STATUS.pending)[isAr ? 'ar' : 'en']}</span>
      </li>)}
    </Reveal>}
  </div>
}
