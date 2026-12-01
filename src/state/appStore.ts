import { create } from 'zustand'
import { DEFAULT_T } from '../data/timeScale'
import type { DetailLevel, MetricKey } from '../data/types'

export type AtlasView = 'map' | 'globe' | 'list'

/** Which map pins to draw when diamonds pile up (August 1945). */
export type PinFilter = 'both' | 'countries' | 'incidents'

/** First open selects the Marco Polo Bridge incident. */
export const DEFAULT_INCIDENT_ID = 'marco-polo'

export function pinsShown(filter: PinFilter): { countries: boolean; incidents: boolean } {
  switch (filter) {
    case 'both':
      return { countries: true, incidents: true }
    case 'countries':
      return { countries: true, incidents: false }
    case 'incidents':
      return { countries: false, incidents: true }
    default: {
      const _never: never = filter
      return _never
    }
  }
}

interface AppState {
  time: number
  playing: boolean
  metric: MetricKey
  detail: DetailLevel
  view: AtlasView
  selectedCountryId: string | null
  selectedIncidentId: string | null
  selectedPersonId: string | null
  hoveredCountryId: string | null
  hoveredIncidentId: string | null
  showSources: boolean
  pinFilter: PinFilter
  setTime: (t: number) => void
  setPlaying: (p: boolean) => void
  setMetric: (m: MetricKey) => void
  setDetail: (d: DetailLevel) => void
  setView: (view: AtlasView) => void
  selectCountry: (id: string | null) => void
  selectIncident: (id: string | null) => void
  selectPerson: (id: string | null) => void
  setHoveredCountry: (id: string | null) => void
  setHoveredIncident: (id: string | null) => void
  setShowSources: (v: boolean) => void
  setPinFilter: (pinFilter: PinFilter) => void
}

export const useAppStore = create<AppState>((set) => ({
  time: DEFAULT_T,
  playing: false,
  metric: 'economicPower',
  detail: 'overview',
  view: 'map',
  selectedCountryId: null,
  selectedIncidentId: DEFAULT_INCIDENT_ID,
  selectedPersonId: null,
  hoveredCountryId: null,
  hoveredIncidentId: null,
  showSources: false,
  pinFilter: 'both',
  setTime: (time) => set({ time }),
  setPlaying: (playing) => set({ playing }),
  setMetric: (metric) => set({ metric }),
  setDetail: (detail) => set({ detail }),
  setView: (view) => set({ view }),
  selectCountry: (selectedCountryId) =>
    set({
      selectedCountryId,
      selectedIncidentId: null,
      selectedPersonId: null,
      playing: false,
    }),
  selectIncident: (selectedIncidentId) =>
    set({
      selectedIncidentId,
      selectedCountryId: null,
      selectedPersonId: null,
      playing: false,
    }),
  selectPerson: (selectedPersonId) =>
    set({
      selectedPersonId,
      selectedCountryId: null,
      selectedIncidentId: null,
      playing: false,
    }),
  setHoveredCountry: (hoveredCountryId) => set({ hoveredCountryId }),
  setHoveredIncident: (hoveredIncidentId) => set({ hoveredIncidentId }),
  setShowSources: (showSources) => set({ showSources }),
  setPinFilter: (pinFilter) => set({ pinFilter }),
}))
