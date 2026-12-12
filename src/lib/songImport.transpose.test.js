import { describe, expect, it } from 'vitest'
import { transposeChord } from './songImport.js'

describe('transposeChord: single chords', () => {
  it.each([
    ['B', 1, 'C'],
    ['E', 1, 'F'],
    ['C', -1, 'B'],
    ['F', -1, 'E'],
    ['B/D#', 1, 'C/E'],
    ['Bb', 1, 'B'],
    ['Ab', -1, 'G'],
    ['F#m7', 6, 'Cm7'],
    ['Gsus4', 2, 'Asus4'],
    ['Cmaj7', 12, 'Cmaj7'],
    ['C', -13, 'B'],
  ])('%s %+d semitones -> %s', (chord, semitones, expected) => {
    expect(transposeChord(chord, semitones)).toBe(expected)
  })

  it('keeps flats as flats and sharps as sharps', () => {
    expect(transposeChord('Eb', 2)).toBe('F')
    expect(transposeChord('Eb', 1)).toBe('E')
    expect(transposeChord('Db', 2)).toBe('Eb')
    expect(transposeChord('C#', 2)).toBe('D#')
  })

  it('returns the input unchanged for zero, empty or missing values', () => {
    expect(transposeChord('G', 0)).toBe('G')
    expect(transposeChord('', 3)).toBe('')
    expect(transposeChord(null, 3)).toBe('')
  })
})

describe('transposeChord: mixed Arabic / English charts', () => {
  it('transposes bracketed chords inside Arabic lyrics without touching the Arabic text', () => {
    const chart = '[Am]قلبي [F]يسبح [C/E]لك'
    expect(transposeChord(chart, 2)).toBe('[Bm]قلبي [G]يسبح [D/F#]لك')
  })

  it('transposes a chord line that sits above an Arabic lyric line and leaves the lyric unchanged', () => {
    const chart = 'Am   F  G\nيا رب  أنت'
    expect(transposeChord(chart, 2)).toBe('Bm   G  A\nيا رب  أنت')
  })

  it('transposes chords written on the same line as Arabic words', () => {
    expect(transposeChord('Am  F  G  أنا', 1)).toBe('A#m  F#  G#  أنا')
  })

  it('handles English and Arabic sections in one chart', () => {
    const chart = '[Verse 1]\n[G]Amazing grace [C/E]how sweet\nأنت صالح C\nA mighty God is here'
    expect(transposeChord(chart, 2)).toBe('[Verse 1]\n[A]Amazing grace [D/F#]how sweet\nأنت صالح D\nA mighty God is here')
  })

  it('does not treat English words that start with A-G as chords', () => {
    expect(transposeChord('A Big God', 2)).toBe('A Big God')
    expect(transposeChord('Draw Me Close To You', 3)).toBe('Draw Me Close To You')
  })

  it('round-trips: up then down returns the original chart', () => {
    const chart = '[Em]ربي [C]يسوع [G/B]أنت\nEm  C  G  D'
    expect(transposeChord(transposeChord(chart, 5), -5)).toBe(chart)
  })
})

describe('transposeChord: edge cases', () => {
  it.each([
    ['Cb', 1, 'C'],
    ['Fb', 1, 'F'],
    ['E#', 1, 'F#'],
    ['B#', -1, 'B'],
    ['Cbmaj7/Eb', 2, 'Dbmaj7/F'],
  ])('handles the rare spelling %s %+d -> %s', (chord, semitones, expected) => {
    expect(transposeChord(chord, semitones)).toBe(expected)
  })

  it('handles very large shifts in both directions', () => {
    expect(transposeChord('Am', -200)).toBe(transposeChord('Am', -200 % 12))
    expect(transposeChord('Am', 1201)).toBe('A#m')
  })

  it('ignores fractions and invalid shift values instead of printing "undefined"', () => {
    expect(transposeChord('C', 0.5)).toBe('C')
    expect(transposeChord('C', 2.9)).toBe('D')
    expect(transposeChord('C', '2')).toBe('D')
    expect(transposeChord('C', 'abc')).toBe('C')
    expect(transposeChord('C', Number.NaN)).toBe('C')
    expect(transposeChord('C', Infinity)).toBe('C')
  })
})
