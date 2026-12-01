import { useEffect, useMemo, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, Stars, Html } from '@react-three/drei'
import * as THREE from 'three'
import {
  alignmentAt,
  countriesActiveAt,
  dateLabelFromFraction,
  incidentsVisible,
  involvementLabel,
  latLonToVec3,
  maxMetricValue,
  metricAtYear,
  yearFromFraction,
} from '../data/selectors'
import type { Side } from '../data/types'
import { BorderNotice } from './BorderNotice'
import { MetricEvidenceLine } from './MetricEvidenceLine'
import { ww2Dataset } from '../data/ww2Dataset'
import { buildEarthTexture } from '../geo/earthMap'
import { incidentTitle, resolveLocalized } from '../data/localize'
import { useLocale } from '../shared/i18n/useLocale'
import { useT } from '../shared/i18n/translate'
import { pinsShown, useAppStore } from '../state/appStore'
import type { Country, Incident } from '../data/types'

const R = 2.2
/** Slight lift above the mesh to avoid z-fighting — markers sit on the ground. */
const SURFACE_EPS = 0.012
const INCIDENT_EPS = 0.018

function sideColor(side: Side, unsure: boolean): string {
  if (unsure) return '#c4a03a'
  if (side === 'axis') return '#c45c3a'
  if (side === 'allies') return '#3a7ec4'
  return '#8a8a6a'
}

function surfacePose(lat: number, lon: number, radius: number) {
  const [x, y, z] = latLonToVec3(lat, lon, radius)
  const dir = new THREE.Vector3(x, y, z).normalize()
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir)
  return { position: [x, y, z] as [number, number, number], quaternion: quat }
}

function Earth({ map }: { map: THREE.Texture }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    map.anisotropy = gl.capabilities.getMaxAnisotropy()
    map.colorSpace = THREE.SRGBColorSpace
    map.needsUpdate = true
    invalidate()
  }, [gl, invalidate, map])

  return (
    <mesh>
      <sphereGeometry args={[R, 64, 64]} />
      {/* Unlit, so the shared equirectangular basemap is not shaded into a grey sphere. */}
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  )
}

function Atmosphere() {
  return (
    <mesh>
      <sphereGeometry args={[R * 1.012, 64, 64]} />
      <meshBasicMaterial
        color="#6aa0c8"
        transparent
        opacity={0.06}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}

function MarkerLabel({
  title,
  lines,
  kind,
}: {
  title: string
  lines: string[]
  kind: 'country' | 'incident'
}) {
  const t = useT()
  return (
    <div className={`globe-label globe-label--${kind}`}>
      <div className="globe-label-kind">
        {kind === 'country' ? t('countryPinKind') : t('incidentPinKind')}
      </div>
      <strong>{title}</strong>
      {lines.map((l) => (
        <div key={l}>{l}</div>
      ))}
    </div>
  )
}

function CountryMarker({ country, year }: { country: Country; year: number }) {
  const metric = useAppStore((s) => s.metric)
  const selected = useAppStore((s) => s.selectedCountryId === country.id)
  const hovered = useAppStore((s) => s.hoveredCountryId === country.id)
  const selectCountry = useAppStore((s) => s.selectCountry)
  const setHoveredCountry = useAppStore((s) => s.setHoveredCountry)
  const locale = useLocale((s) => s.locale)
  const time = useAppStore((s) => s.time)
  const point = metricAtYear(country, metric, year)
  const max = maxMetricValue(metric, year)

  const pose = useMemo(
    () => surfacePose(country.lat, country.lon, R + SURFACE_EPS),
    [country.lat, country.lon],
  )

  if (!point) return null

  const t = Math.min(1, point.value / max)
  const pinR = 0.026 + t * 0.032
  const { side, involvement } = alignmentAt(country, time)
  const unsure = point.certainty === 'unsure'
  const color = sideColor(side, unsure)
  const estimatedPoint = point.provenance === 'interpolated' || point.provenance === 'held'
  const showLabel = selected || hovered
  const accent = unsure ? '#c4a03a' : color

  return (
    <group position={pose.position} quaternion={pose.quaternion}>
      {/* Hit target — flat on surface, clickable */}
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          selectCountry(country.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
          setHoveredCountry(country.id)
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
          setHoveredCountry(null)
        }}
      >
        <circleGeometry args={[0.1, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Ground disc — metric size encoded in radius, not height */}
      <mesh scale={selected || hovered ? 1.2 : 1}>
        <circleGeometry args={[pinR, 28]} />
        <meshStandardMaterial
          color={selected ? '#f0e6c8' : accent}
          emissive={selected || hovered ? accent : '#000000'}
          emissiveIntensity={selected ? 0.4 : hovered ? 0.22 : 0.08}
          roughness={0.55}
          metalness={0.1}
          transparent={estimatedPoint}
          opacity={estimatedPoint ? 0.55 : 1}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Outer ring flush on ground */}
      <mesh>
        <ringGeometry args={[pinR * 1.05, pinR * (selected || hovered ? 1.55 : 1.35), 28]} />
        <meshBasicMaterial
          color={selected ? '#f0e6c8' : accent}
          transparent
          opacity={selected || hovered ? 0.9 : 0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Tiny center bead so the pin reads as a “dot” on the sphere */}
      <mesh position={[0, 0, 0.004]}>
        <sphereGeometry args={[pinR * 0.35, 12, 12]} />
        <meshStandardMaterial
          color={selected ? '#fff8e0' : accent}
          emissive={accent}
          emissiveIntensity={0.15}
        />
      </mesh>

      {showLabel && (
        <Html
          distanceFactor={7.5}
          position={[0, pinR * 2.2, 0.04]}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[20, 0]}
        >
          <MarkerLabel
            kind="country"
            title={resolveLocalized(country.name, locale).text}
            lines={[
              dateLabelFromFraction(time),
              involvementLabel(involvement),
            ]}
          />
        </Html>
      )}
      {showLabel && (
        <Html
          distanceFactor={7.5}
          position={[0, pinR * 3.4, 0.04]}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[19, 0]}
        >
          <MetricEvidenceLine point={point} country={country} metric={metric} />
        </Html>
      )}
    </group>
  )
}

function IncidentMarker({ incident }: { incident: Incident }) {
  const selected = useAppStore((s) => s.selectedIncidentId === incident.id)
  const hovered = useAppStore((s) => s.hoveredIncidentId === incident.id)
  const selectIncident = useAppStore((s) => s.selectIncident)
  const setHoveredIncident = useAppStore((s) => s.setHoveredIncident)
  const t = useT()
  const locale = useLocale((s) => s.locale)
  const time = useAppStore((s) => s.time)
  const pose = useMemo(
    () => surfacePose(incident.lat, incident.lon, R + INCIDENT_EPS),
    [incident.lat, incident.lon],
  )
  const showLabel = selected || hovered
  const size = selected || hovered ? 0.038 : 0.03

  return (
    <group position={pose.position} quaternion={pose.quaternion}>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          selectIncident(incident.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          document.body.style.cursor = 'pointer'
          setHoveredIncident(incident.id)
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
          setHoveredIncident(null)
        }}
      >
        <circleGeometry args={[0.09, 20]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Diamond flat on the ground (XY), normal = outward */}
      <mesh rotation={[0, 0, Math.PI / 4]} scale={selected || hovered ? 1.15 : 1}>
        <planeGeometry args={[size * 1.6, size * 1.6]} />
        <meshStandardMaterial
          color={selected ? '#fff1a8' : '#e8c547'}
          emissive="#a08020"
          emissiveIntensity={selected ? 0.7 : hovered ? 0.45 : 0.25}
          side={THREE.DoubleSide}
          roughness={0.4}
        />
      </mesh>

      {(selected || hovered) && (
        <mesh>
          <ringGeometry args={[size * 1.1, size * 1.55, 20]} />
          <meshBasicMaterial
            color="#f5d76e"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {showLabel && (
        <Html
          distanceFactor={7.5}
          position={[0, size * 2.4, 0.04]}
          style={{ pointerEvents: 'none' }}
          zIndexRange={[20, 0]}
        >
          <MarkerLabel
            kind="incident"
            title={resolveLocalized(incidentTitle(incident), locale).text}
            lines={[
              incident.date,
              t('scrubberLine', { date: dateLabelFromFraction(time) }),
              t('incidentSurfaceHint'),
            ]}
          />
        </Html>
      )}
    </group>
  )
}

function SceneContent({ map }: { map: THREE.Texture }) {
  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const time = useAppStore((s) => s.time)
  const detail = useAppStore((s) => s.detail)
  const year = yearFromFraction(time)
  const metric = useAppStore((s) => s.metric)
  const pinFilter = useAppStore((s) => s.pinFilter)
  const shownPins = pinsShown(pinFilter)
  const incidents = useMemo(() => incidentsVisible(detail, year), [detail, year])
  const active = useMemo(() => countriesActiveAt(year, metric), [year, metric])

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 3, 2]} intensity={1.15} />
      <directionalLight position={[-3, -1, -2]} intensity={0.3} />
      <Stars radius={80} depth={40} count={reduceMotion ? 400 : 2200} factor={3} saturation={0} fade speed={reduceMotion ? 0 : 0.4} />
      <Earth map={map} />
      <Atmosphere />
      {shownPins.countries &&
        active.map((c) => <CountryMarker key={c.id} country={c} year={year} />)}
      {shownPins.incidents && incidents.map((i) => <IncidentMarker key={i.id} incident={i} />)}
      <OrbitControls
        enablePan
        enableZoom
        autoRotate={false}
        enableDamping={!reduceMotion}
        minDistance={3.2}
        maxDistance={10}
        rotateSpeed={reduceMotion ? 0.35 : 0.55}
        zoomSpeed={0.7}
        makeDefault
      />
    </>
  )
}

function SelectionHud() {
  const t = useT()
  const locale = useLocale((s) => s.locale)
  const time = useAppStore((s) => s.time)
  const countryId = useAppStore((s) => s.selectedCountryId)
  const incidentId = useAppStore((s) => s.selectedIncidentId)
  const hoveredCountryId = useAppStore((s) => s.hoveredCountryId)
  const hoveredIncidentId = useAppStore((s) => s.hoveredIncidentId)

  const focusCountryId = countryId ?? hoveredCountryId
  const focusIncidentId = incidentId ?? hoveredIncidentId
  const c = focusCountryId
    ? ww2Dataset.countries.find((x) => x.id === focusCountryId)
    : null
  const inc = focusIncidentId
    ? ww2Dataset.incidents.find((x) => x.id === focusIncidentId)
    : null
  const sticky = Boolean(countryId || incidentId)

  if (!c && !inc) {
    return (
      <div className="globe-hud-stack">
        <div className="globe-hud">{dateLabelFromFraction(time)}</div>
        <div className="globe-legend">
          <span className="leg leg-country">{t('legCountrySurface')}</span>
          <span className="leg leg-incident">{t('legIncidentSurface')}</span>
          <span className="leg">{t('amberUnsure')}</span>
          <span className="leg">● {t('seriesAnchor')}</span>
          <span className="leg">◐ {t('seriesInterpolated')}</span>
        </div>
        <p className="globe-hint">{t('globeHint')}</p>
      </div>
    )
  }

  return (
    <div className="globe-hud-stack">
      <div className="globe-hud globe-hud--focus">
        <span className="globe-hud-kind">{c ? t('countryEntity') : t('incidentKind')}</span>
        <strong>
          {c ? resolveLocalized(c.name, locale).text : inc ? resolveLocalized(incidentTitle(inc), locale).text : ''}
        </strong>
        <span>
          {dateLabelFromFraction(time)}
          {c ? ` · ${involvementLabel(alignmentAt(c, time).involvement)}` : ''}
          {inc && !c ? ` · ${inc.date}` : ''}
          {sticky ? ` · ${t('selected')}` : ` · ${t('hover')}`}
        </span>
      </div>
      <div className="globe-legend">
        <span className="leg leg-country">{t('legCountry')}</span>
        <span className="leg leg-incident">{t('legIncident')}</span>
      </div>
    </div>
  )
}

export function Globe() {
  const t = useT()
  const [map, setMap] = useState<THREE.Texture | null>(null)
  const [mapError, setMapError] = useState(false)

  useEffect(() => {
    let alive = true
    let tex: THREE.Texture | null = null
    buildEarthTexture(2048)
      .then((texture) => {
        if (!alive) {
          texture.dispose()
          return
        }
        tex = texture
        setMap(texture)
      })
      .catch((err) => {
        console.warn(err)
        if (alive) setMapError(true)
      })
    return () => {
      alive = false
      tex?.dispose()
    }
  }, [])

  return (
    <div className="globe-wrap">
      {map ? (
        <Canvas
          camera={{ position: [0, 1.2, 5.2], fov: 42 }}
          dpr={[1, 1.5]}
          frameloop="demand"
          gl={{ antialias: true, toneMapping: THREE.NoToneMapping, preserveDrawingBuffer: true }}
          aria-label={t('mapAlt')}
        >
          <color attach="background" args={['#0b1220']} />
          <SceneContent map={map} />
        </Canvas>
      ) : (
        <p className="globe-loading" role="status">
          {mapError ? t('globeError') : t('loadingMap')}
        </p>
      )}
      <BorderNotice />
      <SelectionHud />
    </div>
  )
}
