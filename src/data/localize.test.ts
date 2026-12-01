import { describe, expect, it } from 'vitest'
import { glossaryZhHant } from './glossary.zh-Hant'
import { incidents } from './incidents'
import { incidentTitle, resolveLocalized } from './localize'

describe('incidentTitle', () => {
  it('applies only reviewed glossary terms to matching incidents', () => {
    const matched = new Set<string>()
    for (const entry of glossaryZhHant) {
      expect(entry.zhHantReviewed).toBe(true)
      for (const id of entry.incidentIds) {
        matched.add(id)
        const incident = incidents.find((item) => item.id === id)
        expect(incident?.title.en).toBe(entry.en)
        const titled = incidentTitle(incident!)
        expect(titled.zhHant).toBe(entry.zhHant)
        expect(resolveLocalized(titled, 'zh-Hant')).toEqual({
          text: entry.zhHant,
          fallback: false,
          warn: false,
        })
      }
    }
    for (const incident of incidents) {
      if (matched.has(incident.id)) continue
      expect(incident.title.zhHant).toBeUndefined()
      expect(incident.summaryOverview.zhHant).toBeUndefined()
      expect(incident.summaryStandard.zhHant).toBeUndefined()
      expect(incident.summaryDeep.zhHant).toBeUndefined()
      const titled = incidentTitle(incident)
      expect(titled.zhHant).toBeUndefined()
      expect(resolveLocalized(titled, 'zh-Hant').fallback).toBe(true)
      expect(resolveLocalized(titled, 'zh-Hant').text).toBe(incident.title.en)
    }
  })
})
