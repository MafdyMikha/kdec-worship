import test from 'node:test'
import assert from 'node:assert/strict'
import { buildParticipationInsights } from '../src/lib/participation.js'

const service = (id, date, status, fields = {}) => ({
  id, date, status: 'scheduled', team: [{ personId: 'me', role: 'Drummer', status }], setlist: [], ...fields,
})

test('counts confirmed services served in the last year and upcoming assignments', () => {
  const insights = buildParticipationInsights([
    service('a', '2026-11-01', 'confirmed', { status: 'completed' }),
    service('b', '2026-10-01', 'confirmed'),
    service('c', '2025-10-01', 'confirmed'), // older than a year
    service('d', '2026-11-20', 'pending'),
    service('e', '2026-11-25', 'declined'),
    service('f', '2026-11-22', 'confirmed', { status: 'cancelled' }),
    service('g', '2026-11-23', 'confirmed', { archivedAt: '2026-11-10' }),
    { id: 'h', date: '2026-11-01', team: [{ personId: 'other', status: 'confirmed' }] },
  ], 'me', '2026-11-15')
  assert.equal(insights.servedThisYear, 2)
  assert.equal(insights.upcoming, 1)
  assert.equal(insights.topRole, 'Drummer')
})

test('response rate covers the last year and is null without assignments', () => {
  const insights = buildParticipationInsights([
    service('a', '2026-11-01', 'confirmed'), service('b', '2026-11-20', 'pending'),
    service('c', '2026-11-21', 'declined'), service('d', '2026-11-22', 'pending'),
  ], 'me', '2026-11-15')
  assert.equal(insights.responseRate, 50)
  assert.equal(buildParticipationInsights([], 'me', '2026-11-15').responseRate, null)
})

test('songs count unique setlist songs from the last quarter and upcoming, excluding declined', () => {
  const insights = buildParticipationInsights([
    service('a', '2026-10-01', 'confirmed', { setlist: [{ songId: 's1' }, { songId: 's2' }] }),
    service('b', '2026-11-30', 'pending', { setlist: [{ songId: 's2' }, { songId: 's3' }] }),
    service('c', '2026-11-30', 'declined', { setlist: [{ songId: 's9' }] }),
    service('d', '2026-05-01', 'confirmed', { setlist: [{ songId: 's8' }] }),
  ], 'me', '2026-11-15')
  assert.equal(insights.songs, 3)
})

test('monthly buckets run oldest first and cross the year boundary', () => {
  const insights = buildParticipationInsights([
    service('a', '2026-01-10', 'confirmed'), service('b', '2026-01-20', 'confirmed'),
    service('c', '2025-12-05', 'confirmed'), service('d', '2026-02-01', 'pending'),
  ], 'me', '2026-02-14', 3)
  assert.deepEqual(insights.monthly, [
    { month: '2025-12', count: 1 }, { month: '2026-01', count: 2 }, { month: '2026-02', count: 0 },
  ])
})
