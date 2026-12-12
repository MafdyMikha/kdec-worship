import test from 'node:test'
import assert from 'node:assert/strict'
import { easeOutCubic, iconIntensity, resolveMotionLevel, revealMode, staggerDelay, STAGGER } from '../src/motion/tokens.js'

test('motion level defaults to full and honours the reduced-motion system setting', () => {
  assert.equal(resolveMotionLevel(null, false), 'full')
  assert.equal(resolveMotionLevel(null, true), 'reduced')
  assert.equal(resolveMotionLevel('full', true), 'reduced')
  assert.equal(resolveMotionLevel('minimal', false), 'minimal')
  assert.equal(resolveMotionLevel('minimal', true), 'minimal')
  assert.equal(resolveMotionLevel('reduced', false), 'reduced')
  assert.equal(resolveMotionLevel('bogus', false), 'full')
})

test('icons only animate at full motion and never beyond the requested intensity', () => {
  assert.equal(iconIntensity('full', 'full'), 'full')
  assert.equal(iconIntensity('full', 'subtle'), 'subtle')
  assert.equal(iconIntensity('full', 'weird'), 'static')
  assert.equal(iconIntensity('full', 'hero'), 'full')
  assert.equal(iconIntensity('full', 'card'), 'subtle')
  assert.equal(iconIntensity('full', 'list'), 'static')
  assert.equal(iconIntensity('reduced', 'full'), 'static')
  assert.equal(iconIntensity('minimal', 'full'), 'static')
})

test('reveals rise, fade or stay put by level, and stagger is capped', () => {
  assert.deepEqual(['full', 'reduced', 'minimal'].map(revealMode), ['rise', 'fade', 'none'])
  assert.equal(staggerDelay(0), 0)
  assert.equal(staggerDelay(2, 50), 100)
  assert.equal(staggerDelay(100, 50), STAGGER.max * 50)
  assert.equal(staggerDelay(-3), 0)
  assert.equal(easeOutCubic(0), 0)
  assert.equal(easeOutCubic(1), 1)
  assert.equal(easeOutCubic(2), 1)
})
