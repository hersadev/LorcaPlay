import { useState } from 'react'
import { byNumber, cardTitle, INKS, normalize, rarityLabel } from '../../lib/lorcana'
import type { Card, Counts } from '../../lib/types'

export type OwnFilter = 'all' | 'owned' | 'missing' | 'dupes' | 'wish'
export type SortBy = 'num' | 'name' | 'cost' | 'price'

export interface FilterState {
  q: string
  own: OwnFilter
  ink: string | null
  type: string | null
  rarity: string | null
  /** Coste exacto; MAX_COST significa «MAX_COST o más» */
  cost: number | null
  sort: SortBy
}

const MAX_COST = 8

export const EMPTY_FILTERS: FilterState = {
  q: '',
  own: 'all',
  ink: null,
  type: null,
  rarity: null,
  cost: null,
  sort: 'num',
}

const OWN: { id: OwnFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'owned', label: 'Tengo' },
  { id: 'missing', label: 'Faltan' },
  { id: 'dupes', label: 'Repes' },
  { id: 'wish', label: 'Deseadas' },
]

const TYPES = [
  { id: 'Character', label: 'Personaje' },
  { id: 'Action', label: 'Acción' },
  { id: 'Song', label: 'Canción' },
  { id: 'Item', label: 'Objeto' },
  { id: 'Location', label: 'Localización' },
]

const RARITIES = ['Common', 'Uncommon', 'Rare', 'Super_rare', 'Legendary', 'Epic', 'Enchanted', 'Iconic', 'Promo']

const SORTS: { id: SortBy; label: string }[] = [
  { id: 'num', label: 'Número' },
  { id: 'name', label: 'Nombre' },
  { id: 'cost', label: 'Coste' },
  { id: 'price', label: 'Precio' },
]

export const isFiltering = (f: FilterState) =>
  f.q.trim() !== '' || f.own !== 'all' || f.ink !== null || f.type !== null || f.rarity !== null || f.cost !== null

const price = (c: Card) => c.usdFoil != null && c.usd == null ? c.usdFoil : (c.usd ?? 0)

const SORTERS: Record<SortBy, (a: Card, b: Card) => number> = {
  num: (a, b) => a.set.localeCompare(b.set, undefined, { numeric: true }) || byNumber(a, b),
  name: (a, b) => cardTitle(a).localeCompare(cardTitle(b)),
  cost: (a, b) => (a.cost ?? 99) - (b.cost ?? 99) || cardTitle(a).localeCompare(cardTitle(b)),
  price: (a, b) => price(b) - price(a),
}

export function applyFilters(cards: Card[], f: FilterState, owned: Counts, wish: Set<string>) {
  const words = normalize(f.q.trim()).split(/\s+/).filter(Boolean)
  const out = cards.filter((c) => {
    const o = owned[c.id]
    const count = o ? o.n + o.f : 0
    if (f.own === 'owned' && !count) return false
    if (f.own === 'missing' && count) return false
    if (f.own === 'dupes' && count < 2) return false
    if (f.own === 'wish' && !wish.has(c.id)) return false
    if (f.ink && c.ink !== f.ink && !c.inks?.includes(f.ink)) return false
    if (f.type && !c.type.includes(f.type)) return false
    if (f.rarity && c.rarity !== f.rarity) return false
    if (f.cost != null && (f.cost >= MAX_COST ? (c.cost ?? -1) < MAX_COST : c.cost !== f.cost)) return false
    if (words.length) {
      const hay = normalize(`${c.name} ${c.version ?? ''} ${c.num}`)
      if (!words.every((w) => hay.includes(w))) return false
    }
    return true
  })
  return out.sort(SORTERS[f.sort])
}

interface Props {
  value: FilterState
  onChange: (f: FilterState) => void
  placeholder?: string
}

export function Filters({ value, onChange, placeholder = 'Buscar por nombre o número' }: Props) {
  const [more, setMore] = useState(false)
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch })
  const extra = [value.type, value.rarity, value.cost].filter((x) => x != null).length + (value.sort !== 'num' ? 1 : 0)

  return (
    <div className="filters">
      <div className="filters__search">
        <input
          type="search"
          className="input"
          placeholder={placeholder}
          value={value.q}
          onChange={(e) => set({ q: e.target.value })}
        />
        <button className={`btn ${more || extra ? 'btn--on' : ''}`} onClick={() => setMore(!more)} aria-expanded={more}>
          Filtros{extra ? ` · ${extra}` : ''}
        </button>
      </div>
      <div className="segmented segmented--scroll" role="radiogroup" aria-label="Filtrar por posesión">
        {OWN.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={value.own === o.id}
            className={value.own === o.id ? 'on' : ''}
            onClick={() => set({ own: o.id })}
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
            onClick={() => set({ ink: value.ink === i.id ? null : i.id })}
          >
            <i /> {i.label}
          </button>
        ))}
      </div>

      {more && (
        <div className="filters__more">
          <ChipGroup
            label="Tipo"
            options={TYPES}
            value={value.type}
            onChange={(type) => set({ type })}
          />
          <ChipGroup
            label="Rareza"
            options={RARITIES.map((r) => ({ id: r, label: rarityLabel(r) }))}
            value={value.rarity}
            onChange={(rarity) => set({ rarity })}
          />
          <ChipGroup
            label="Coste"
            options={Array.from({ length: MAX_COST + 1 }, (_, i) => ({ id: String(i), label: i === MAX_COST ? `${i}+` : String(i) }))}
            value={value.cost == null ? null : String(value.cost)}
            onChange={(cost) => set({ cost: cost == null ? null : Number(cost) })}
          />
          <div className="filters__group">
            <span>Ordenar por</span>
            <div className="segmented">
              {SORTS.map((s) => (
                <button key={s.id} className={value.sort === s.id ? 'on' : ''} onClick={() => set({ sort: s.id })}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <button className="link-btn" onClick={() => onChange({ ...EMPTY_FILTERS, q: value.q })}>
            Quitar filtros
          </button>
        </div>
      )}
    </div>
  )
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { id: string; label: string }[]
  value: string | null
  onChange: (v: string | null) => void
}) {
  return (
    <div className="filters__group">
      <span>{label}</span>
      <div className="chips">
        {options.map((o) => (
          <button
            key={o.id}
            className={`chip chip--plain ${value === o.id ? 'on' : ''}`}
            onClick={() => onChange(value === o.id ? null : o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
