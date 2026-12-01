import { EVIDENCE_LABELS } from './labels'
import type { BadgeLevel } from './types'
import './evidence.css'

export function EvidenceBadge({
  level,
  storedUnsure = false,
  onClick,
  compact = false,
}: {
  level: BadgeLevel
  /** Keep the word unsure visible when an interpolated/held point is also stored unsure. */
  storedUnsure?: boolean
  onClick?: () => void
  /** List rows: icon plus one word. Detail keeps the full label. */
  compact?: boolean
}) {
  return (
    <span className="evidence-row">
      <BadgeFace level={level} onClick={onClick} compact={compact} />
      {storedUnsure && level !== 'unsure' ? (
        <BadgeFace level="unsure" onClick={onClick} compact={compact} />
      ) : null}
    </span>
  )
}

function BadgeFace({
  level,
  onClick,
  compact,
}: {
  level: BadgeLevel
  onClick?: () => void
  compact: boolean
}) {
  const label = EVIDENCE_LABELS[level]
  const visible = compact ? label.word : label.short
  const text = (
    <>
      <span className="evidence-badge-icon" aria-hidden="true">
        {label.icon}
      </span>
      <span>{visible}</span>
    </>
  )
  const hover = compact ? label.short : label.tooltip
  if (!onClick) {
    return (
      <span className={`evidence-badge evidence-${level}`} title={hover}>
        {text}
      </span>
    )
  }
  return (
    <button
      type="button"
      className={`evidence-badge evidence-${level}`}
      title={hover}
      aria-label={compact ? label.word : label.short}
      onClick={onClick}
    >
      {text}
    </button>
  )
}
