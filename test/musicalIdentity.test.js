import test from 'node:test'
import assert from 'node:assert/strict'
import { buildStageArrangement, identityForPerson, identityLabel, resolveIdentity, IDENTITIES } from '../src/lib/musicalIdentity.js'

test('every default worship role resolves to a dedicated identity', () => {
  const expected = {
    'Worship Leader': 'worship-leader', 'Music Director': 'music-director', 'Service Leader': 'service-leader',
    Vocalist: 'vocalist', Vocal: 'vocalist', 'Background Vocal': 'vocalist', Choir: 'choir',
    'Pianist/Keys': 'keyboard', Piano: 'piano', Keyboard: 'keyboard', 'Acoustic Guitar': 'acoustic-guitar',
    'Electric Guitar': 'electric-guitar', 'Bass Guitar': 'bass-guitar', Drummer: 'drums', Percussion: 'percussion',
    Violin: 'violin', Cello: 'cello', Saxophone: 'saxophone', 'AUX Instrument': 'aux', 'Sound Engineer': 'sound-engineer',
    Projection: 'projection', Media: 'media', Lyrics: 'projection', Lighting: 'lighting', Camera: 'camera',
  }
  for (const [name, key] of Object.entries(expected)) assert.equal(resolveIdentity(name), key, name)
})

test('vocal ranges and Arabic role names are recognised', () => {
  assert.equal(resolveIdentity('Soprano'), 'soprano')
  assert.equal(resolveIdentity('Alto'), 'alto')
  assert.equal(resolveIdentity('Tenor'), 'tenor')
  assert.equal(resolveIdentity('Bass Vocal'), 'bass-vocal')
  assert.equal(resolveIdentity('Electric Bass'), 'bass-guitar')
  assert.equal(resolveIdentity('قائد التسبيح'), 'worship-leader')
  assert.equal(resolveIdentity('مهندس الصوت'), 'sound-engineer')
  assert.equal(resolveIdentity('عازف كمان'), 'violin')
  assert.equal(resolveIdentity('سوبرانو'), 'soprano')
  assert.equal(resolveIdentity('كيبورد'), 'keyboard')
  assert.equal(resolveIdentity('درامز'), 'drums')
})

test('category drives the fallback and disambiguates a bare "Bass"', () => {
  assert.equal(resolveIdentity({ name: 'Bass', slug: 'bass', category: { slug: 'vocals' } }), 'bass-vocal')
  assert.equal(resolveIdentity({ name: 'Bass', slug: 'bass', category: { slug: 'instruments' } }), 'bass-guitar')
  assert.equal(resolveIdentity({ name: 'Ushers', slug: 'ushers', category: { slug: 'technical' } }), 'media')
  assert.equal(resolveIdentity({ name: 'Greeter', slug: 'greeter', category: { slug: 'other' } }), 'serving')
  assert.equal(resolveIdentity(''), 'serving')
  assert.equal(resolveIdentity(null), 'serving')
})

test('labels exist in both languages for every identity', () => {
  for (const key of Object.keys(IDENTITIES)) {
    assert.ok(identityLabel(key, false).length > 1)
    assert.ok(identityLabel(key, true).length > 1)
  }
  assert.equal(identityLabel('unknown-key'), 'Serving')
})

test('a person shows the primary role first and every other role they hold', () => {
  const identity = identityForPerson({ primaryRole: 'Pianist/Keys', roles: ['Worship Leader', 'Pianist/Keys', 'Keyboard'] })
  assert.equal(identity.primary.key, 'keyboard')
  assert.equal(identity.primary.roleName, 'Pianist/Keys')
  assert.deepEqual(identity.secondary.map(entry => entry.roleName), ['Worship Leader', 'Keyboard'])
  assert.deepEqual(identityForPerson({ roles: ['Projection', 'Lyrics'] }).secondary.map(entry => entry.roleName), ['Lyrics'])
  assert.equal(identityForPerson({ role: 'Drummer' }).primary.key, 'drums')
  assert.equal(identityForPerson({}).primary.key, 'serving')
  assert.equal(identityForPerson(null).primary.key, 'serving')
})

test('a person uses the configured role definition when one is available', () => {
  const roles = [{ name: 'Bass', slug: 'bass', category: { slug: 'vocals' } }]
  assert.equal(identityForPerson({ roles: ['Bass'] }, roles).primary.key, 'bass-vocal')
})

test('stage arrangement groups the team into illustrative zones and skips declined members', () => {
  const team = [
    { personId: 'a', role: 'Worship Leader', status: 'confirmed', person: { name: 'A' } },
    { personId: 'b', role: 'Drummer', status: 'pending', person: { name: 'B' } },
    { personId: 'c', role: 'Vocalist', status: 'confirmed', person: { name: 'C' } },
    { personId: 'd', role: 'Sound Engineer', status: 'confirmed', person: { name: 'D' } },
    { personId: 'e', role: 'Electric Guitar', status: 'declined', person: { name: 'E' } },
    { personId: 'f', role: 'Pianist/Keys', status: 'confirmed', person: { name: 'F' } },
  ]
  const zones = buildStageArrangement(team)
  assert.deepEqual(zones.map(zone => zone.id), ['back', 'front', 'lead', 'booth'])
  assert.deepEqual(zones.find(zone => zone.id === 'back').members.map(member => member.personId), ['b', 'f'])
  assert.equal(zones.find(zone => zone.id === 'lead').members[0].identity, 'worship-leader')
  assert.ok(!zones.flatMap(zone => zone.members).some(member => member.personId === 'e'))
  assert.deepEqual(buildStageArrangement([]), [])
})

test('Arabic frame drums, double bass and host resolve precisely', () => {
  assert.equal(resolveIdentity('رق'), 'percussion')
  assert.equal(resolveIdentity('دف'), 'percussion')
  assert.equal(resolveIdentity('Double Bass'), 'cello')
  assert.equal(resolveIdentity('Bass Guitar'), 'bass-guitar')
  assert.equal(resolveIdentity('Host'), 'service-leader')
  assert.notEqual(resolveIdentity('Ghost'), 'service-leader')
})

test('default role names are shown in Arabic; custom names stay as entered', async () => {
  const { roleDisplayName } = await import('../src/lib/musicalIdentity.js')
  assert.equal(roleDisplayName('Worship Leader', true), 'قائد التسبيح')
  assert.equal(roleDisplayName('Pianist/Keys', true), 'بيانو/كيبورد')
  assert.equal(roleDisplayName('Pianist/Keys', false), 'Pianist/Keys')
  assert.equal(roleDisplayName('Oud Soloist', true), 'Oud Soloist')
  assert.equal(roleDisplayName('', true), '')
})
