// Personal participation insights, computed from the services already loaded
// for the signed-in member. Dates are ISO yyyy-mm-dd strings in Cairo time.

const shiftMonths = (isoDate, months) => {
  const [year, month] = isoDate.split('-').map(Number)
  const index = year * 12 + (month - 1) + months
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}
const shiftDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/**
 * @param services loaded services (UI shape: date, status, archivedAt, team[], setlist[])
 * @param userId   the member
 * @param today    Cairo date, yyyy-mm-dd
 * @param months   how many monthly buckets to return (oldest first)
 */
export function buildParticipationInsights(services = [], userId, today, months = 6) {
  const yearAgo = shiftDays(today, -365)
  const quarterAgo = shiftDays(today, -90)
  const live = services.filter(service => service && !service.archivedAt && service.status !== 'cancelled')
  const mine = live.map(service => ({ service, member: (service.team || []).find(entry => entry.personId === userId) }))
    .filter(entry => entry.member)

  const past = mine.filter(({ service }) => service.date < today)
  const upcoming = mine.filter(({ service, member }) => service.date >= today && member.status !== 'declined')
  const served = past.filter(({ service, member }) => member.status === 'confirmed' && service.date >= yearAgo)

  const recent = mine.filter(({ service }) => service.date >= yearAgo)
  const answered = recent.filter(({ member }) => member.status === 'confirmed' || member.status === 'declined').length
  const responseRate = recent.length ? Math.round((answered / recent.length) * 100) : null

  const songIds = new Set()
  for (const { service, member } of mine) {
    if (member.status === 'declined' || service.date < quarterAgo) continue
    for (const item of service.setlist || []) if (item.songId) songIds.add(item.songId)
  }

  const currentMonth = today.slice(0, 7)
  const monthly = Array.from({ length: months }, (_, index) => {
    const month = shiftMonths(`${currentMonth}-01`, index - (months - 1))
    return { month, count: past.filter(({ service, member }) => member.status === 'confirmed' && service.date.slice(0, 7) === month).length }
  })

  const roles = new Map()
  for (const { member } of served) if (member.role) roles.set(member.role, (roles.get(member.role) || 0) + 1)
  const topRole = [...roles.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] || null

  return {
    servedThisYear: served.length,
    upcoming: upcoming.length,
    responseRate,
    songs: songIds.size,
    monthly,
    topRole,
  }
}
