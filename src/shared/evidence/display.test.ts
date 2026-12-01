import { describe, expect, it } from 'vitest'
import { measuredValueText, reviewDisplay } from './display'

describe('measuredValueText', () => {
  it('includes unit on disputed ranges', () => {
    const text = measuredValueText(
      { level: 'disputed', low: 10, high: 5, unit: 'M' },
      'en',
    )
    expect(text).toContain('M')
    expect(text).toMatch(/5.*10|10.*5/)
  })

  it('returns localized no-data token when value is missing', () => {
    const text = measuredValueText({ level: 'unverified' }, 'en')
    expect(text.length).toBeGreaterThan(0)
    expect(text).not.toBe('')
  })
})

describe('reviewDisplay', () => {
  it('does not mark a missing review date unverified when citations are listed', () => {
    expect(
      reviewDisplay({
        level: 'estimated',
        sources: ['Maddison Project Database'],
      }),
    ).toEqual({ kind: 'omitted' })
  })

  it('marks the review unverified only when there is no source', () => {
    expect(reviewDisplay({ level: 'unverified' })).toEqual({ kind: 'unverified' })
    expect(reviewDisplay({ level: 'unverified', sources: [] })).toEqual({ kind: 'unverified' })
  })

  it('shows a stored review date', () => {
    expect(reviewDisplay({ level: 'sourced', lastReviewed: '2020-01-01', sources: ['Britannica'] })).toEqual({
      kind: 'date',
      text: '2020-01-01',
    })
  })
})
