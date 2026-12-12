import test from 'node:test'
import assert from 'node:assert/strict'
import { pickActiveSection } from '../src/lib/sectionSpy.js'

const sections = (tops) => tops.map((top, index) => ({ id: `s${index}`, top, bottom: top + 300 }))

test('no chip is marked while the reader is above the first section', () => {
  assert.equal(pickActiveSection(sections([500, 900, 1400]), 800), null)
})

test('the section that has passed the reading line is marked', () => {
  assert.equal(pickActiveSection(sections([-400, 100, 700]), 800), 's1')
})

test('the last section is marked once the page bottom is reached', () => {
  assert.equal(pickActiveSection(sections([-900, -300, 500]), 800, { atEnd: true }), 's2')
})

test('reaching the end does not mark a last section that is still off screen', () => {
  assert.equal(pickActiveSection(sections([-900, 100, 900]), 800, { atEnd: true }), 's1')
})

test('no sections means nothing is marked', () => {
  assert.equal(pickActiveSection([], 800), null)
})
