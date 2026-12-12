import test from 'node:test'
import assert from 'node:assert/strict'
import { initialsOf } from '../src/lib/initials.js'

test('two words give two initials', () => {
  assert.equal(initialsOf('Mafdy Mikha'), 'MM')
})

test('one word gives one initial', () => {
  assert.equal(initialsOf('Mafdy'), 'M')
})

test('extra spaces and a third word are ignored', () => {
  assert.equal(initialsOf('  mafdy   mikha hanna '), 'MM')
})

test('Arabic names keep whole letters', () => {
  assert.equal(initialsOf('مافدي حنا'), 'مح')
})

test('an empty name uses the fallback', () => {
  assert.equal(initialsOf('', 'K'), 'K')
  assert.equal(initialsOf(null), '?')
})
