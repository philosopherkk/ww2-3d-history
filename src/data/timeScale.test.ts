import { describe, expect, it } from 'vitest'
import { DEFAULT_INCIDENT_ID } from '../state/appStore'
import { incidentsVisible, yearFromFraction } from './selectors'
import { DEFAULT_T, dateFromT, tFromDate, tFromIsoDate } from './timeScale'

describe('timeScale', () => {
  it('default time is 7 July 1937', () => {
    const { year, month } = dateFromT(DEFAULT_T)
    expect(year).toBe(1937)
    expect(month).toBe(7)
    expect(DEFAULT_T).toBeCloseTo(tFromIsoDate('1937-07-07'), 6)
  })

  it('maps Japan surrender date into [0,1]', () => {
    const t = tFromIsoDate('1945-09-02')
    expect(t).toBeGreaterThan(0.99)
    expect(t).toBeLessThanOrEqual(1)
  })

  it('shows Marco Polo Bridge at the lowest detail on the default date', () => {
    const visible = incidentsVisible('overview', yearFromFraction(DEFAULT_T))
    expect(visible.some((incident) => incident.id === DEFAULT_INCIDENT_ID)).toBe(true)
  })

  it('round-trips Sep 1939 via tFromDate', () => {
    const t = tFromDate(1939, 9, 1)
    expect(dateFromT(t).year).toBe(1939)
    expect(dateFromT(t).month).toBe(9)
  })
})
