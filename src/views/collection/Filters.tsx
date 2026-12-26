import { INKS, normalize } from '../../lib/lorcana'
import type { Card, Collection } from '../../lib/types'

export type OwnFilter = 'all' | 'owned' | 'missing' | 'dupes'

export interface FilterState {
  q: string
  own: OwnFilter
  ink: string | null
}

export const EMPTY_FILTERS: FilterState = { q: '', own: 'all', ink: null }

const OWN: { id: OwnFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'owned', label: 'Tengo' },
  { id: 'missing', label: 'Me faltan' },
  { id: 'dupes', label: 'Repetidas' },
]

export function applyFilters(cards: Card[], f: FilterState, owned: Collection) {
  const q = normalize(f.q.trim())
  return cards.filter((c) => {
    const o = owned[c.id]
    const count = o ? o.n + o.f : 0
    if (f.own === 'owned' && !count) return false
    if (f.own === 'missing' && count) return false
    if (f.own === 'dupes' && count < 2) return false
    if (f.ink && c.ink !== f.ink && !c.inks?.includes(f.ink)) return false
    if (q && !normalize(`${c.name} ${c.version ?? ''} ${c.num}`).includes(q)) return false
    return true
  })
}

interface Props {
  value: FilterState
  onChange: (f: FilterState) => void
  placeholder?: string
}

export function Filters({ value, onChange, placeholder = 'Buscar por nombre o número' }: Props) {
  return (
    <div className="filters">
      <input
        type="search"
        className="input"
        placeholder={placeholder}
        value={value.q}
        onChange={(e) => onChange({ ...value, q: e.target.value })}
      />
      <div className="segmented" role="radiogroup" aria-label="Filtrar por posesión">
        {OWN.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={value.own === o.id}
            className={value.own === o.id ? 'on' : ''}
            onClick={() => onChange({ ...value, own: o.id })}
          >
            {o.label}
          </button>
        ))}
      </div>
      <div className="chips" role="radiogroup" aria-label="Filtrar por tinta">
        {INKS.map((i) => (
          <button
            key={i.id}
            role="radio"
            aria-checked={value.ink === i.id}
            className={`chip ${value.ink === i.id ? 'on' : ''}`}
            style={{ '--ink': i.color } as React.CSSProperties}
            onClick={() => onChange({ ...value, ink: value.ink === i.id ? null : i.id })}
          >
            <i /> {i.label}
          </button>
        ))}
      </div>
    </div>
  )
}
