import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { format, isValid, parseISO } from 'date-fns'
import { ar } from 'date-fns/locale'
import { ArrowUpRight, Bell, CalendarDays, Check, ClipboardList, Clock3, ListMusic, RefreshCw, ScanLine, Users } from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'
import { MemberAvatar, MusicalIcon, IdentityBadge } from '../components/identity'
import TeamStage from '../components/identity/TeamStage.jsx'
import { identityForPerson, identityLabel, roleDisplayName } from '../lib/musicalIdentity.js'
import { buildParticipationInsights } from '../lib/participation.js'
import { CountUp, Reveal, useMotion, useParallax } from '../motion'
import { useStore } from '../store/useStore.jsx'
import { useLang } from '../lib/i18n.jsx'
import { buildDashboardSchedule, resolveDashboardEvent } from '../lib/dashboard.js'
import { eventType, cairoToday } from '../lib/planningCalendar.js'
import { primaryLeader } from '../lib/ministry.js'
import { scheduleLabels } from '../lib/quarterlySchedule.js'
import { hasPermission } from '../lib/permissions.js'
import { formatClock } from '../lib/time.js'
import Header from '../components/layout/Header.jsx'
import './dashboard.css'

const detailUrl = event => `/services/${event.parentId || event.id}?view=details`
const setlistUrl = event => `${detailUrl(event)}&tab=setlist`
const scheduleUrl = event => `/schedule?year=${event.date.slice(0, 4)}&quarter=${Math.ceil(Number(event.date.slice(5, 7)) / 3)}&event=${encodeURIComponent(event.parentId || event.id)}`

function Panel({ title, icon, children, className = '', headingRef }) {
  return <section className={`dashboard-panel mi-host ${className}`}>
    <h3 ref={headingRef} tabIndex={headingRef ? -1 : undefined}><span className="dashboard-icon">{icon}</span>{title}</h3>
    {children}
  </section>
}


// The stepped vertical bars of the church tower, reused as a living waveform.
function HarmonicBars({ count = 29 }) {
  const middle = (count - 1) / 2
  return <div className="dh-bars" aria-hidden="true">
    {Array.from({ length: count }, (_, index) => {
      const distance = Math.abs(index - middle) / middle
      return <span key={index} style={{ '--h': (1 - distance * .82).toFixed(3), '--i': index }}/>
    })}
  </div>
}

function JourneySection({ id, title, lead, children, className = '' }) {
  return <Reveal as="section" id={id} className={`journey-section ${className}`} aria-labelledby={`${id}-title`}>
    <header className="journey-heading">
      <h2 id={`${id}-title`} tabIndex={-1}>{title}</h2>
      {lead && <p>{lead}</p>}
    </header>
    {children}
  </Reveal>
}

function MonthlyBars({ months, isAr }) {
  const max = Math.max(1, ...months.map(month => month.count))
  const label = month => format(parseISO(`${month.month}-01`), 'MMM', { locale: isAr ? ar : undefined })
  return <figure className="insight-bars">
    <div className="insight-bars-plot" role="img" aria-label={months.map(month => `${label(month)} ${month.count}`).join(', ')}>
      {months.map(month => <div key={month.month} className="insight-bar">
        <span className="insight-bar-value" aria-hidden="true">{month.count || ''}</span>
        <span className="insight-bar-fill" style={{ '--h': (month.count / max).toFixed(3) }} aria-hidden="true"/>
        <span className="insight-bar-label" aria-hidden="true">{label(month)}</span>
      </div>)}
    </div>
  </figure>
}

function scrollToSection(event, id, smooth) {
  event.preventDefault()
  const section = document.getElementById(id)
  if (!section) return
  section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  section.querySelector('h2')?.focus({ preventScroll: true })
}

export default function Dashboard({ renderAssignmentActions }) {
  const { services, songs, people, currentUser, announcements, quarterly, organizationSettings, worshipRoles, excuseRequests,
    substituteRequests, updateTeamMemberStatus, attendanceSessions, attendanceRecords, loading, dashboardErrors, loadAll } = useStore()
  const { t, isAr } = useLang()
  const [teamView, setTeamView] = useState(false)
  const [selectedDay, setSelectedDay] = useState(null)
  const [selectedEventId, setSelectedEventId] = useState(null)
  const [readinessFilter, setReadinessFilter] = useState(null)
  const agendaRef = useRef(null)
  const outgoingAgenda = useRef(null)

  useLayoutEffect(() => {
    const snapshot = outgoingAgenda.current
    if (!snapshot) return
    outgoingAgenda.current = null
    const list = agendaRef.current
    const layer = list.parentElement
    layer.append(snapshot)
    const fadeOut = snapshot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out' })
    const fadeIn = list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' })
    fadeOut.onfinish = () => snapshot.remove()
    return () => {
      fadeOut.cancel()
      fadeIn.cancel()
      snapshot.remove()
    }
  }, [selectedDay, teamView])

  function changeAgenda(apply) {
    // Follow the app's motion level, which already folds in the device setting.
    if (document.documentElement.dataset.motion === 'full') {
      const snapshot = agendaRef.current.cloneNode(true)
      snapshot.inert = true
      snapshot.setAttribute('aria-hidden', 'true')
      snapshot.classList.add('dashboard-agenda-outgoing')
      outgoingAgenda.current = snapshot
    }
    setSelectedEventId(null)
    setReadinessFilter(null)
    apply()
  }

  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const heroAction = useRef(null)
  const topAction = useRef(null)
  const responsesHeading = useRef(null)

  useLayoutEffect(() => {
    if (saving || !notice || document.activeElement !== document.body) return
    const target = notice.retryButton || (notice.returnFocus === 'top' ? (topAction.current || heroAction.current)
      : notice.returnFocus === 'hero' ? heroAction.current
      : notice.returnFocus === 'responses' ? responsesHeading.current : null)
    target?.focus()
  }, [notice, saving])
  const lang = isAr ? 'ar' : 'en'
  const copy = (en, arabic) => isAr ? arabic : en
  const dateLabel = (date, pattern = 'EEE, d MMM') => format(parseISO(date), pattern, { locale: isAr ? ar : undefined })
  const dateTime = event => <span className="dashboard-meta">{dateLabel(event.date)} <span aria-hidden="true">·</span> <bdi>{formatClock(event.time, isAr)}</bdi></span>
  const responseSettings = { timezone: organizationSettings.timezone, slots: quarterly.slots }
  const schedule = buildDashboardSchedule(services, currentUser.id, new Date(), responseSettings)
  const { pending, assignment, personal } = schedule
  const canSeeTeam = schedule.upcoming.length > 0 || schedule.days.some(day => day.events.length) || teamView
  const agenda = schedule.days.map(day => ({ ...day, events: day.events.filter(event => teamView || personal(event)) }))
  const selectedDayIndex = agenda.findIndex(day => day.date === selectedDay)
  const visibleDays = agenda.filter(day => (!selectedDay || day.date === selectedDay) && day.events.length)
  const { selectedEvent, next } = resolveDashboardEvent(visibleDays, selectedDay, selectedEventId, schedule.next)
  const emptyDay = Boolean(selectedDay && !next)
  const nextRole = next && personal(next) ? assignment(next) : null
  const nextSource = services.find(event => event.id === next?.parentId)
  const setlist = [...(nextSource?.setlist || [])].sort((a, b) => a.order - b.order)
  const leaderId = nextSource && primaryLeader(nextSource, worshipRoles)
  const leader = nextSource?.team.find(member => member.personId === leaderId)?.person || people.find(person => person.id === leaderId)
  const isUpcoming = next && schedule.upcoming.some(event => event.calendarId === next.calendarId)
  const nextPending = next && pending.some(event => event.calendarId === next.calendarId)
  const locked = event => excuseRequests.some(request => request.service_id === event.parentId && request.person_id === currentUser.id && ['pending', 'approved'].includes(request.status))
    || substituteRequests.some(request => request.service_id === event.parentId && request.requester_id === currentUser.id && ['open', 'filled'].includes(request.status))
  const canManage = hasPermission(currentUser, 'schedules.manage') || hasPermission(currentUser, 'services.edit')
  const allReports = hasPermission(currentUser, 'reports.view')
  const ownReports = hasPermission(currentUser, 'reports.own')
  const showAdmin = canManage || allReports || ownReports
  const managedUpcoming = schedule.upcoming.filter(event => !event.isRehearsal &&
    (canManage || primaryLeader(event, worshipRoles) === currentUser.id))
  const managedIds = new Set(managedUpcoming.map(event => event.id))
  const openSlots = quarterly.slots.filter(slot => managedIds.has(slot.serviceId) && slot.state === 'vacant')
  const needsResponses = managedUpcoming.filter(event => event.team.some(member => member.status === 'pending'))
  const readinessEvent = showAdmin && managedUpcoming.find(event => event.id === next?.parentId)
  const readiness = readinessEvent && quarterly.ready ? [
    { id: 'confirmed', label: copy('Confirmed', 'مؤكد'), rows: readinessEvent.team.filter(member => member.status === 'confirmed') },
    { id: 'pending', label: copy('Pending', 'بانتظار الرد'), rows: readinessEvent.team.filter(member => member.status === 'pending') },
    { id: 'vacant', label: copy('Unfilled', 'شاغر'), rows: openSlots.filter(slot => slot.serviceId === readinessEvent.id) },
  ] : []
  const readinessTotal = readiness.reduce((total, group) => total + group.rows.length, 0)
  const expandedGroup = readiness.find(group => group.id === readinessFilter)
  const reportServiceIds = new Set(services.filter(event => primaryLeader(event, worshipRoles) === currentUser.id).map(event => event.id))
  const scopedAttendance = attendanceSessions.filter(session => allReports || reportServiceIds.has(session.serviceId))
  const attendanceCount = scopedAttendance.reduce((total, session) => total + (attendanceRecords[session.id] || []).filter(record => record.check_in_at).length, 0)

  const updates = [
    ...quarterly.inbox.filter(item => item.recipient === currentUser.id).flatMap(item => {
      const event = services.find(service => service.id === item.serviceId)
      if (!event || !scheduleLabels[lang][item.kind]) return []
      return [{ key: `schedule-${item.id}`, date: item.createdAt, title: event.title, text: scheduleLabels[lang][item.kind], to: scheduleUrl(event) }]
    }),
    ...announcements.map(item => ({
      key: `news-${item.id}`, date: item.created_at || item.date, title: item.title, text: item.content,
      to: `/announcements#announcement-${item.id}`,
    })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 4)

  async function confirm(event, trigger, source) {
    if (saving) return
    const currentSchedule = buildDashboardSchedule(services, currentUser.id, new Date(), responseSettings)
    if (!currentSchedule.pending.some(item => item.calendarId === event.calendarId)) {
      setNotice({ error: true, text: copy('This event is no longer open for responses.', 'انتهت فترة الرد على هذه الفعالية.') })
      return
    }
    const hadFocus = document.activeElement === trigger
    setSaving(true)
    setNotice(null)
    try {
      const result = await updateTeamMemberStatus(event.parentId || event.id, currentUser.id, 'confirmed')
      if (!result?.success || result.error) throw new Error()
      setNotice({ eventId: event.parentId, returnFocus: hadFocus ? source : null, text: copy('Attendance confirmed.', 'تم تأكيد حضورك.') })
    } catch {
      setNotice({ error: true, retryButton: hadFocus ? trigger : null, text: copy('Couldn’t verify your response. Refresh before trying again.', 'تعذّر التحقق من ردك. حدّث الصفحة قبل المحاولة مرة أخرى.') })
    } finally {
      setSaving(false)
    }
  }

  async function refresh() {
    try {
      await loadAll()
    } catch {
      setNotice({ error: true, text: copy('Couldn’t refresh the dashboard.', 'تعذّر تحديث الرئيسية.') })
    }
  }

  const unavailable = copy('This information is temporarily unavailable.', 'هذه المعلومات غير متاحة مؤقتًا.')
  const empty = text => <p className="dashboard-muted">{text}</p>
  const sameEvent = pendingEvent => pendingEvent.id === next?.parentId && !next.isRehearsal
  const remainingPending = pending.filter(event => !sameEvent(event))
  const otherAssignments = schedule.upcoming.filter(event => !event.isRehearsal && !sameEvent(event)
    && assignment(event)?.status === 'confirmed' && personal(event))
  const eventName = event => event.isRehearsal ? copy('Rehearsal', 'بروفة') : eventType(event)[lang]
  const formatUpdateDate = value => {
    const date = parseISO(value || '')
    return isValid(date) ? dateLabel(cairoToday(date), 'd MMM') : ''
  }

  const { level } = useMotion()
  const stageRef = useRef(null)
  useParallax(stageRef, -0.08)
  const identity = identityForPerson(currentUser, worshipRoles)
  // The edited profile name wins when it is already in Latin script; otherwise use the English name if there is one.
  const displayName = (!isAr && !/[A-Za-z]/.test(currentUser.name || '') && currentUser.nameEn) || currentUser.name
  const firstName = displayName?.trim().split(/\s+/)[0] || currentUser.email
  const insights = buildParticipationInsights(services, currentUser.id, schedule.today)
  const heroNext = schedule.nextPersonal || null
  const heroRole = heroNext ? assignment(heroNext) : null
  const heroPending = heroNext && pending.some(event => event.calendarId === heroNext.calendarId)
  const heroSource = heroNext ? services.find(event => event.id === heroNext.parentId) : null
  const heroSetlist = heroSource?.setlist?.length ? heroSource.setlist.length : 0
  const latestNews = announcements[0] || null
  // Prefer the event the member is assigned to, so "Serving with you" is true.
  const teamSource = heroSource || nextSource
  const onTeam = Boolean(teamSource?.team?.some(member => member.personId === currentUser?.id))
  const teamMembers = (teamSource?.team || []).map(member => ({ ...member, person: member.person || people.find(person => person.id === member.personId) }))
  const joinDate = currentUser.joinDate ? parseISO(currentUser.joinDate) : null
  const journey = [
    ['j-identity', copy('Your roles', 'أدوارك')],
    ['j-upcoming', copy('Coming up', 'القادم')],
    ['j-setlist', copy('Setlist', 'الترانيم')],
    ['j-team', copy('Serving with you', 'يخدمون معك')],
    ['j-responses', copy('Needs your response', 'بانتظار ردك'), pending.length],
    ['j-updates', copy('Team updates', 'المستجدات')],
    ['j-insights', copy('Your participation', 'مشاركتك')],
  ]  // Mark the section in view so the chips show where the reader is.
  const [activeSection, setActiveSection] = useState(null)
  const journeyIds = journey.map(([id]) => id).join(' ')
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const sections = journeyIds.split(' ').map(id => document.getElementById(id)).filter(Boolean)
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (visible) setActiveSection(visible.target.id)
    }, { rootMargin: '-25% 0px -65% 0px' })
    sections.forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [journeyIds])


  return <div className="worship-dashboard">
    <div className="dashboard-heading">
      <Header/>
    </div>

    <section className="dh" aria-labelledby="dh-greeting">
      <div className="dh-light" ref={stageRef} aria-hidden="true"/>
      <div className="dh-top">
        <BrandLogo variant="lockup" surface="dark" eager sizes="64px"/>
        <div className="dashboard-links">
          <Link to="/schedule"><CalendarDays size={16} aria-hidden="true"/>{t('schedule')}</Link>
          <Link to="/attendance"><ScanLine size={16} aria-hidden="true"/>{t('attendance')}</Link>
          <button type="button" onClick={refresh} disabled={loading} aria-label={copy('Refresh dashboard', 'تحديث الرئيسية')}><RefreshCw size={16} aria-hidden="true"/></button>
        </div>
      </div>

      <div className="dh-main">
        <div className="dh-person">
          <MemberAvatar person={currentUser} identity={identity.primary.key} size="xl" intensity="subtle"/>
          <div className="dh-words">
            <h1 id="dh-greeting" className="dh-greeting">{copy('Welcome back,', 'أهلاً بعودتك،')} <bdi>{firstName}</bdi>.</h1>
            <p className="dh-role"><bdi>{identityLabel(identity.primary.key, isAr)}</bdi> <span aria-hidden="true">·</span> {copy('Worship Team', 'فريق التسبيح')}</p>
            {identity.secondary.length > 0 && <p className="dh-also">{copy('Also serving as', 'يخدم أيضًا كـ')} {identity.secondary.map(entry => <bdi key={entry.roleName}>{roleDisplayName(entry.roleName, isAr)}</bdi>).reduce((all, item, index) => index ? [...all, isAr ? '، ' : ', ', item] : [item], [])}</p>}
          </div>
        </div>
        <div className="dh-instrument" aria-hidden="true">
          <span className="dh-ring"/><span className="dh-ring"/><span className="dh-ring"/>
          <MusicalIcon identity={identity.primary.key} intensity="hero" size={190} label=""/>
        </div>
      </div>

      <div className="dh-cards">
        <div className="dh-next" data-state={heroRole?.status || 'none'}>
          <p className="dh-card-label"><Clock3 size={15} aria-hidden="true"/>{heroNext?.isRehearsal ? copy('Your next rehearsal', 'بروفتك القادمة') : copy('Your next service', 'خدمتك القادمة')}</p>
          {heroNext ? <>
            <p className="dh-next-title"><bdi>{heroNext.title}</bdi></p>
            <p className="dh-next-meta">{dateLabel(heroNext.date, 'EEEE d MMMM')} <span aria-hidden="true">·</span> <bdi>{formatClock(heroNext.time, isAr)}</bdi>{heroRole && <> <span aria-hidden="true">·</span> <bdi>{roleDisplayName(heroRole.role, isAr)}</bdi></>}</p>
            <div className="dh-next-actions">
              {heroRole && <span className="dh-status" data-state={heroRole.status}>{scheduleLabels[lang][heroRole.status]}</span>}
              {heroPending && !locked(heroNext)
                ? <button type="button" className="dh-primary k-press" disabled={saving} onClick={click => confirm(heroNext, click.currentTarget, 'top')}><Check size={16} aria-hidden="true"/>{copy('Confirm attendance', 'تأكيد الحضور')}</button>
                : <Link ref={topAction} className="dh-primary k-press" to={heroSetlist ? setlistUrl(heroNext) : scheduleUrl(heroNext)}>{heroSetlist ? copy('Open setlist', 'فتح قائمة الترانيم') : copy('View event', 'عرض الفعالية')}<ArrowUpRight size={16} aria-hidden="true"/></Link>}
            </div>
          </> : <p className="dh-next-title dh-quiet">{loading ? t('loading') : dashboardErrors.services ? unavailable : copy('Nothing assigned yet. Your next assignment will appear here.', 'لا توجد تكليفات بعد. سيظهر تكليفك القادم هنا.')}</p>}
        </div>
        {latestNews && <Link className="dh-note" to={`/announcements#announcement-${latestNews.id}`}>
          <p className="dh-card-label"><Bell size={15} aria-hidden="true"/>{copy('From the team', 'من الفريق')}</p>
          <p className="dh-note-title" dir="auto">{latestNews.title}</p>
          <p className="dh-note-text" dir="auto">{latestNews.content}</p>
        </Link>}
      </div>
      <HarmonicBars/>
    </section>

    {notice && <p className="dashboard-notice" role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
    {loading && <p className="dashboard-muted" role="status">{t('loading')}</p>}

    <nav className="journey-nav" aria-label={copy('Sections on this page', 'أقسام هذه الصفحة')}>
      {journey.map(([id, label, count]) => <a key={id} href={`#${id}`} aria-current={activeSection === id ? 'true' : undefined} onClick={event => scrollToSection(event, id, level === 'full')}>{label}{count > 0 && <span className="journey-count">{count}</span>}</a>)}
    </nav>

    <JourneySection id="j-identity" title={copy('Your roles', 'أدوارك')} lead={copy('How you serve the worship team, from your profile.', 'طريقة خدمتك في فريق التسبيح، من ملفك الشخصي.')}>
      <div className="identity-strip">
        <div className="identity-primary mi-host">
          <IdentityBadge identity={identity.primary.key} size="xl" intensity="card"/>
          <div>
            <p className="identity-name"><bdi>{roleDisplayName(identity.primary.roleName, isAr) || identityLabel(identity.primary.key, isAr)}</bdi></p>
            <p className="dashboard-muted">{identity.primary.roleName ? copy('Your primary role', 'دورك الأساسي') : copy('Add your roles in your profile.', 'أضف أدوارك من ملفك الشخصي.')}</p>
          </div>
        </div>
        {identity.secondary.length > 0 && <ul className="identity-secondary">
          {identity.secondary.map(entry => <li key={entry.roleName} className="mi-host"><IdentityBadge identity={entry.key} roleName={entry.roleName} size="md" intensity="card" showLabel/></li>)}
        </ul>}
        <dl className="identity-facts">
          {joinDate && isValid(joinDate) && <div><dt>{copy('Serving since', 'يخدم منذ')}</dt><dd>{format(joinDate, 'MMMM yyyy', { locale: isAr ? ar : undefined })}</dd></div>}
          {insights.topRole && <div><dt>{copy('Most served as', 'أكثر دور خدم فيه')}</dt><dd><bdi>{roleDisplayName(insights.topRole, isAr)}</bdi></dd></div>}
          <div><dt>{copy('Profile', 'الملف الشخصي')}</dt><dd><Link to="/profile">{copy('View and edit', 'عرض وتعديل')}</Link></dd></div>
        </dl>
      </div>
    </JourneySection>

    <JourneySection id="j-upcoming" title={copy('Coming up', 'القادم')} lead={copy('Services and rehearsals this week. Select one to see its details.', 'الخدمات والبروفات هذا الأسبوع. اختر واحدة لعرض تفاصيلها.')}>
      <div className="journey-grid">
        <Panel title={copy('This week', 'هذا الأسبوع')} icon={<CalendarDays size={17} aria-hidden="true"/>} className="dashboard-agenda">
          {canSeeTeam && <div className="dashboard-toggle" role="group" aria-label={t('schedule')}>
            <button type="button" aria-pressed={!teamView} onClick={() => teamView && changeAgenda(() => setTeamView(false))}>{copy('My schedule', 'جدولي')}</button>
            <button type="button" aria-pressed={teamView} onClick={() => !teamView && changeAgenda(() => setTeamView(true))}>{copy('Team schedule', 'جدول الفريق')}</button>
          </div>}
          <div className="dashboard-date-strip" role="group" aria-label={copy('Filter by day', 'تصفية حسب اليوم')}>
            <span className="dashboard-date-indicator" aria-hidden="true"
              data-visible={selectedDayIndex >= 0} style={{ '--selected-day': Math.max(selectedDayIndex, 0) }}/>
            {agenda.map(day => <button type="button" key={day.date} aria-label={dateLabel(day.date, 'EEEE, d MMMM')}
              aria-pressed={selectedDay === day.date} aria-current={day.date === schedule.today ? 'date' : undefined}
              onClick={() => changeAgenda(() => setSelectedDay(selectedDay === day.date ? null : day.date))}>
              <small>{dateLabel(day.date, 'EEE')}</small><strong>{dateLabel(day.date, 'd')}</strong>
              <span className={day.events.length ? 'dashboard-date-dot' : ''} aria-hidden="true"/>
            </button>)}
          </div>
          <div className="dashboard-agenda-content">
          <div className="dashboard-days" ref={agendaRef}>
            {visibleDays.map(day => <div className="dashboard-day" key={day.date}>
                <span className="dashboard-day-date"><time dateTime={day.date}>{dateLabel(day.date, 'EEE d')}</time>{day.date === schedule.today && <small>{copy('Today', 'اليوم')}</small>}</span>
                <ul>{day.events.map(event => <li key={event.calendarId}>
                  <button type="button" className="dashboard-agenda-event"
                    aria-pressed={selectedEvent?.calendarId === event.calendarId}
                    onClick={() => {
                      setSelectedEventId(event.calendarId)
                      setReadinessFilter(null)
                    }}>
                    <bdi>{event.title}</bdi>
                    <span className="dashboard-meta"><bdi>{formatClock(event.time, isAr)}</bdi> · <bdi>{eventName(event)}</bdi> · {personal(event) ? copy('Assigned to you', 'تكليفك') : copy('Team event', 'فعالية الفريق')}</span>
                  </button>
                </li>)}</ul>
              </div>)}
          {!visibleDays.length && empty(loading ? t('loading') : dashboardErrors.services ? unavailable : selectedDay ? copy('No events on this day.', 'لا توجد فعاليات في هذا اليوم.') : copy('No events on this schedule this week.', 'لا توجد فعاليات في هذا الجدول هذا الأسبوع.'))}
          </div>
          </div>
          <Link className="dashboard-panel-link" to="/schedule">{copy('View schedule', 'عرض الجدول')}<ArrowUpRight size={15} aria-hidden="true"/></Link>
        </Panel>
        <section className="dashboard-hero dashboard-panel" aria-labelledby="dashboard-next">
          <div className={selectedEvent ? 'dashboard-event-enter' : undefined} key={next?.calendarId}>
            <p className="dashboard-kicker"><Clock3 size={16} aria-hidden="true"/>{emptyDay ? dateLabel(selectedDay) : selectedEvent ? copy('Selected event', 'الفعالية المختارة') : copy('Next up', 'الموعد القادم')}{next && !personal(next) && <span>· {copy('Team event', 'فعالية الفريق')}</span>}</p>
            <h3 id="dashboard-next"><bdi>{next?.title || (loading ? t('loading') : dashboardErrors.services ? unavailable : emptyDay ? copy('No events on this day.', 'لا توجد فعاليات في هذا اليوم.') : copy('No upcoming assignments', 'لا توجد تكليفات قادمة'))}</bdi></h3>
            {next && <div className="dashboard-hero-info">
              <p><bdi>{eventName(next)}</bdi> · {dateTime(next)}</p>
              {nextRole && <p className="dashboard-role"><bdi>{nextRole.role}</bdi><span className={notice?.eventId === next.parentId && nextRole.status === 'confirmed' ? 'dashboard-event-enter dashboard-confirmed' : undefined} data-state={nextRole.status}>{notice?.eventId === next.parentId && nextRole.status === 'confirmed' && <Check size={14} aria-hidden="true"/>}{scheduleLabels[lang][nextRole.status]}</span></p>}
            </div>}
            <div className="dashboard-hero-actions">
              {nextPending && !locked(next)
                ? <button className="dashboard-primary" type="button" disabled={saving} onClick={click => confirm(next, click.currentTarget, 'hero')}><Check size={17} aria-hidden="true"/>{copy('Confirm attendance', 'تأكيد الحضور')}</button>
                : <Link ref={heroAction} className="dashboard-primary" to={nextPending ? '/requests' : next && setlist.length ? setlistUrl(next) : next ? scheduleUrl(next) : '/schedule'}>
                  {nextPending ? copy('Review requests', 'مراجعة الطلبات') : next && setlist.length ? copy('Open setlist', 'فتح قائمة الترانيم') : copy('View schedule', 'عرض الجدول')}<ArrowUpRight size={17} aria-hidden="true"/>
                </Link>}
              {nextPending && <Link className="dashboard-hero-link" to={scheduleUrl(next)}>{copy('View event', 'عرض الفعالية')}</Link>}
              {isUpcoming && renderAssignmentActions?.(nextSource, nextRole)}
            </div>
          </div>
        </section>
      </div>
    </JourneySection>

    <JourneySection id="j-setlist" title={copy('Setlist', 'قائمة الترانيم')} lead={copy('The songs prepared for the event above.', 'الترانيم المعدة للفعالية أعلاه.')}>
      <Panel title={copy('Setlist preview', 'معاينة قائمة الترانيم')} icon={<ListMusic size={17} aria-hidden="true"/>} className="dashboard-setlist">
        <div className={selectedEvent ? 'dashboard-event-enter' : undefined} key={next?.calendarId}>
          {selectedEvent && <p className="dashboard-setlist-event"><bdi>{selectedEvent.title}</bdi></p>}
          {leader && <p className="dashboard-muted">{copy('Worship leader', 'قائد التسبيح')} · <bdi>{leader.name}</bdi></p>}
          {setlist.length ? <>
            <ol className="dashboard-tracks">{setlist.slice(0, 5).map((item, index) => {
              const song = songs.find(song => song.id === item.songId) || item.song
              return <li key={item.id}><span aria-hidden="true">{index + 1}</span><bdi>{(isAr ? song?.title : song?.titleEn || song?.title) || copy('Song unavailable', 'الترنيمة غير متاحة')}</bdi>{(item.key || song?.key) && <bdi className="dashboard-key">{item.key || song.key}</bdi>}</li>
            })}</ol>
            <Link className="dashboard-panel-link" to={setlistUrl(next)}>{copy('Open full setlist', 'فتح القائمة كاملة')}<ArrowUpRight size={15} aria-hidden="true"/></Link>
          </> : empty(loading ? t('loading') : dashboardErrors.services ? unavailable : emptyDay ? copy('No events on this day.', 'لا توجد فعاليات في هذا اليوم.') : copy('No setlist available for this event.', 'لا توجد قائمة ترانيم متاحة لهذه الفعالية.'))}
        </div>
      </Panel>
    </JourneySection>

    <JourneySection id="j-team" title={onTeam || !teamSource ? copy('Serving with you', 'يخدمون معك') : copy('The team on duty', 'الفريق في الخدمة')} lead={teamSource ? <>{copy('The team for', 'الفريق في')} <bdi>{teamSource.title}</bdi></> : copy('The team will appear once you are assigned.', 'سيظهر الفريق عند تعيينك.')}>
      {teamSource ? <TeamStage team={teamMembers} worshipRoles={worshipRoles} currentUserId={currentUser.id}/>
        : empty(loading ? t('loading') : dashboardErrors.services ? unavailable : copy('No team to show yet.', 'لا يوجد فريق لعرضه بعد.'))}
    </JourneySection>

    <JourneySection id="j-responses" title={copy('Needs your response', 'بانتظار ردك')} lead={copy('Confirm assignments, send an excuse or request a substitute.', 'أكّد التكليفات أو قدّم عذرًا أو اطلب بديلًا.')}>
      <div className="journey-grid">
        <Panel title={copy('Needs your response', 'بانتظار ردك')} icon={<ClipboardList size={17} aria-hidden="true"/>} className="dashboard-responses" headingRef={responsesHeading}>
          {!pending.length && empty(loading ? t('loading') : dashboardErrors.services ? unavailable : copy('You’re all caught up.', 'لا توجد تكليفات بانتظار ردك.'))}
          {pending.length > 0 && <ul className="dashboard-list">
            {nextPending && !next.isRehearsal && <li><Link to={scheduleUrl(next)}><bdi>{next.title}</bdi>{dateTime(next)}<small>{copy('Respond in event details above', 'رد من تفاصيل الفعالية أعلاه')}</small></Link></li>}
            {remainingPending.map(event => <li className="dashboard-response" key={event.id}>
              <Link to={scheduleUrl(event)}><bdi>{event.title}</bdi>{dateTime(event)}</Link>
              <div className="dashboard-item-actions">
                {locked(event)
                  ? <Link to="/requests">{copy('Review requests', 'مراجعة الطلبات')}</Link>
                  : <button type="button" disabled={saving} onClick={click => confirm(event, click.currentTarget, 'responses')}>{t('confirm')}</button>}
                {renderAssignmentActions?.(services.find(service => service.id === event.parentId), assignment(event))}
              </div>
            </li>)}
          </ul>}
          {renderAssignmentActions && otherAssignments.length > 0 && <details className="dashboard-more">
            <summary>{copy('Manage confirmed assignments', 'إدارة التكليفات المؤكدة')}</summary>
            <ul className="dashboard-list">{otherAssignments.map(event => <li key={event.id} className="dashboard-response">
              <Link to={scheduleUrl(event)}><bdi>{event.title}</bdi>{dateTime(event)}</Link>
              <div className="dashboard-item-actions">{renderAssignmentActions(services.find(service => service.id === event.parentId), assignment(event))}</div>
            </li>)}</ul>
          </details>}
        </Panel>
        {showAdmin && <Panel title={copy('Team overview', 'نظرة على الفريق')} icon={<Users size={17} aria-hidden="true"/>} className="dashboard-overview">
          {!dashboardErrors.services && !dashboardErrors.management && readiness.length > 0 && <div className="dashboard-readiness">
            <p className="dashboard-muted">{copy('Team readiness', 'جاهزية الفريق')} · <bdi>{readinessEvent.title}</bdi></p>
            <div className="dashboard-readiness-bar" aria-hidden="true">
              {readiness.map(group => <span key={group.id} data-state={group.id} style={{ flexGrow: readinessTotal ? group.rows.length / readinessTotal : 0 }}/>)}
            </div>
            <div className="dashboard-readiness-controls">
              {readiness.map(group => <button key={group.id} type="button" aria-pressed={readinessFilter === group.id}
                onClick={() => setReadinessFilter(readinessFilter === group.id ? null : group.id)}>
                <strong>{group.rows.length}</strong>{group.label}
              </button>)}
            </div>
            {expandedGroup && <div className="dashboard-event-enter" key={expandedGroup.id}>
              {expandedGroup.rows.length ? <ul className="dashboard-readiness-roles">{expandedGroup.rows.map((row, index) =>
                <li key={row.id || row.slotId || `${row.personId}-${index}`}><bdi>{row.role}</bdi>{row.person?.name && <> · <bdi>{row.person.name}</bdi></>}</li>)}</ul>
                : empty(copy('No roles in this group.', 'لا توجد أدوار في هذه المجموعة.'))}
              <Link className="dashboard-panel-link" to={scheduleUrl(readinessEvent)}>{copy('Manage in schedule', 'إدارة في الجدول')}<ArrowUpRight size={15} aria-hidden="true"/></Link>
            </div>}
          </div>}
          {dashboardErrors.services || dashboardErrors.management ? empty(unavailable) : <ul className="dashboard-list dashboard-metrics">
            {quarterly.ready && (canManage || ownReports) && <li><Link to={openSlots.length ? scheduleUrl(managedUpcoming.find(event => event.id === openSlots[0].serviceId)) : '/schedule'}><span>{copy('Unfilled assignments', 'التكليفات الشاغرة')}</span><strong>{openSlots.length}</strong></Link></li>}
            {(canManage || ownReports) && <li><Link to={needsResponses.length ? scheduleUrl(needsResponses[0]) : '/schedule'}><span>{copy('Pending team responses', 'ردود الفريق المعلقة')}</span><strong>{needsResponses.reduce((total, event) => total + event.team.filter(member => member.status === 'pending').length, 0)}</strong></Link></li>}
            {(allReports || ownReports) && <li><Link to="/reports?tab=attendance"><span>{copy('Recorded check-ins', 'الحضور المسجل')}</span><strong>{dashboardErrors.attendance ? '—' : attendanceCount}</strong></Link></li>}
          </ul>}
        </Panel>}
      </div>
    </JourneySection>

    <JourneySection id="j-updates" title={copy('Team updates', 'مستجدات الفريق')}>
      <Panel title={copy('Team updates', 'مستجدات الفريق')} icon={<Bell size={17} aria-hidden="true"/>} className="dashboard-updates">
        {updates.length ? <ul className="dashboard-list">{updates.map(item => <li key={item.key}><Link to={item.to}><bdi>{item.title}</bdi>{item.text && <small dir="auto">{item.text}</small>}<span className="dashboard-meta">{formatUpdateDate(item.date)}</span></Link></li>)}</ul>
          : empty(loading ? t('loading') : dashboardErrors.updates ? unavailable : copy('No recent team updates.', 'لا توجد مستجدات للفريق.'))}
        <Link className="dashboard-panel-link" to="/announcements">{t('announcements')}<ArrowUpRight size={15} aria-hidden="true"/></Link>
      </Panel>
    </JourneySection>

    <JourneySection id="j-insights" title={copy('Your participation', 'مشاركتك')} lead={copy('Counted from your assignments in this app.', 'محسوبة من تكليفاتك في التطبيق.')}>
      <div className="insights">
        <dl className="insight-stats">
          <div><dt>{copy('Services served this year', 'خدمات هذا العام')}</dt><dd><CountUp value={insights.servedThisYear}/></dd></div>
          <div><dt>{copy('Upcoming assignments', 'تكليفات قادمة')}</dt><dd><CountUp value={insights.upcoming}/></dd></div>
          <div><dt>{copy('Assignments answered', 'التكليفات التي تم الرد عليها')}</dt><dd>{insights.responseRate === null ? '—' : <CountUp value={insights.responseRate} format={value => `${value}%`}/>}</dd></div>
          <div><dt>{copy('Songs in your setlists', 'ترانيم في قوائمك')}</dt><dd><CountUp value={insights.songs}/></dd></div>
        </dl>
        <div className="insight-chart">
          <p className="insight-chart-title">{copy('Services served by month', 'الخدمات حسب الشهر')}</p>
          <MonthlyBars months={insights.monthly} isAr={isAr}/>
        </div>
      </div>
    </JourneySection>
  </div>
}
