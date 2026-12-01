import { pickText, type PickedText } from '../shared/i18n/pickText'
import type { Locale, LocalizedText } from '../shared/i18n/types'
import { glossaryForIncident } from './glossary.zh-Hant'

const warned = new Set<string>()

export interface ResolvedText extends PickedText {
  /** Dev-only: zh-Hant missing or present but not reviewed. */
  warn: boolean
}

/**
 * Incident titles only. Reviewed glossary terms fill zh-Hant for matching incident ids.
 * Every other string stays without zh-Hant so the UI shows 英文原文. Do not draft new Chinese.
 */
export function incidentTitle(incident: { id: string; title: LocalizedText }): LocalizedText {
  const entry = glossaryForIncident(incident.id)
  if (!entry || entry.en !== incident.title.en) return incident.title
  return {
    en: incident.title.en,
    zhHant: entry.zhHant,
    zhHantReviewed: true,
  }
}

/**
 * Display helper. Missing zh-Hant falls back to English.
 * Glossary terms are applied only through {@link incidentTitle}.
 */
export function resolveLocalized(value: LocalizedText | string, locale: Locale): ResolvedText {
  const obj: LocalizedText = typeof value === 'string' ? { en: value } : value
  const picked = pickText(obj, locale)
  const warn = locale === 'zh-Hant' && (picked.fallback || obj.zhHantReviewed !== true)
  return { ...picked, warn }
}

export function warnMissingZh(english: string) {
  if (!import.meta.env.DEV) return
  if (warned.has(english)) return
  warned.add(english)
  console.warn(`[i18n] missing or unreviewed zh-Hant; showing English original: ${english.slice(0, 140)}`)
}
